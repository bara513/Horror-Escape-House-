import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export type VoiceStatus =
  | 'off'
  | 'disabled_by_host'
  | 'connecting'
  | 'connected'
  | 'error';

export interface VoiceStateSnapshot {
  status: VoiceStatus;
  roomMicEnabled: boolean;
  micMutedByUser: boolean;
  activePeers: number;
  errorAr: string | null;
}

interface PeerConnEntry {
  pc: RTCPeerConnection;
  remoteAudio: HTMLAudioElement;
  pendingIce: RTCIceCandidateInit[];
  remoteDescSet: boolean;
  makingOffer: boolean;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export class VoiceChatManager {
  private roomId: string | null = null;
  private localUid: string | null = null;
  private roomMicEnabled = false;
  private micMutedByUser = false;
  private localStream: MediaStream | null = null;
  private peers = new Map<string, PeerConnEntry>();
  private knownPeerUids = new Set<string>();
  private signalUnsub: Unsubscribe | null = null;
  private processedSignalIds = new Set<string>();
  private status: VoiceStatus = 'off';
  private errorAr: string | null = null;
  private onStateChange: (snap: VoiceStateSnapshot) => void;
  private disposed = false;

  constructor(onStateChange: (snap: VoiceStateSnapshot) => void) {
    this.onStateChange = onStateChange;
  }

  public getSnapshot(): VoiceStateSnapshot {
    let activePeers = 0;
    for (const entry of this.peers.values()) {
      if (
        entry.pc.connectionState === 'connected' ||
        entry.pc.iceConnectionState === 'connected' ||
        entry.pc.iceConnectionState === 'completed'
      ) {
        activePeers += 1;
      }
    }
    return {
      status: this.status,
      roomMicEnabled: this.roomMicEnabled,
      micMutedByUser: this.micMutedByUser,
      activePeers,
      errorAr: this.errorAr,
    };
  }

  private emit(): void {
    if (!this.disposed) {
      this.onStateChange(this.getSnapshot());
    }
  }

  public async configureSession(params: {
    roomId: string | null;
    localUid: string | null;
    roomMicEnabled: boolean;
    peerUids: string[];
  }): Promise<void> {
    const { roomId, localUid, roomMicEnabled, peerUids } = params;

    if (!roomId || !localUid) {
      this.teardownConnections();
      this.roomId = null;
      this.localUid = null;
      this.roomMicEnabled = false;
      this.status = 'off';
      this.errorAr = null;
      this.emit();
      return;
    }

    const roomChanged = this.roomId !== roomId || this.localUid !== localUid;
    if (roomChanged) {
      this.teardownConnections();
      this.roomId = roomId;
      this.localUid = localUid;
    }

    this.roomMicEnabled = roomMicEnabled;
    this.knownPeerUids = new Set(peerUids.filter((u) => u && u !== localUid));

    if (!roomMicEnabled) {
      this.teardownConnections();
      this.status = 'disabled_by_host';
      this.errorAr = null;
      this.emit();
      return;
    }

    // Room mic is enabled by host: ensure signaling subscription + local mic
    this.ensureSignalSubscription();
    await this.ensureLocalAudioTrack();
    this.reconcilePeers();
    this.updateDerivedStatus();
    this.emit();
  }

  public async setUserMuted(muted: boolean): Promise<void> {
    this.micMutedByUser = muted;
    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = !muted;
      }
    } else if (!muted && this.roomMicEnabled && this.roomId && this.localUid) {
      await this.ensureLocalAudioTrack();
      this.reconcilePeers();
    }
    this.updateDerivedStatus();
    this.emit();
  }

  private ensureSignalSubscription(): void {
    if (this.signalUnsub || !this.roomId || !this.localUid) return;
    const path = `rooms/${this.roomId}/signals`;
    const q = query(
      collection(db, 'rooms', this.roomId, 'signals'),
      where('roomId', '==', this.roomId),
      where('targetUid', '==', this.localUid),
    );
    this.signalUnsub = onSnapshot(
      q,
      (snap) => {
        for (const change of snap.docChanges()) {
          if (change.type === 'added' && !this.processedSignalIds.has(change.doc.id)) {
            this.processedSignalIds.add(change.doc.id);
            const data = change.doc.data();
            void this.handleIncomingSignal(change.doc.id, {
              senderUid: String(data.senderUid || ''),
              kind: String(data.kind || '') as 'offer' | 'answer' | 'ice',
              payload: String(data.payload || ''),
            });
          }
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch {
          // Keep voice failure isolated so game remains playable
          this.status = 'error';
          this.errorAr = 'تعذر الاتصال بقناة المايك الصوتية';
          this.emit();
        }
      },
    );
  }

  private async ensureLocalAudioTrack(): Promise<void> {
    if (this.localStream || !this.roomMicEnabled || this.micMutedByUser) return;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      this.status = 'error';
      this.errorAr = 'المتصفح لا يدعم المايك الصوتي المباشر';
      this.emit();
      return;
    }

    try {
      this.status = 'connecting';
      this.errorAr = null;
      this.emit();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      if (this.disposed || !this.roomMicEnabled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.localStream = stream;
      for (const track of stream.getAudioTracks()) {
        track.enabled = !this.micMutedByUser;
      }
      // Attach local audio track to any existing peer connections
      for (const entry of this.peers.values()) {
        const senders = entry.pc.getSenders();
        for (const track of stream.getAudioTracks()) {
          if (!senders.some((s) => s.track?.id === track.id)) {
            entry.pc.addTrack(track, stream);
          }
        }
      }
    } catch {
      this.status = 'error';
      this.errorAr = 'تم رفض إذن المايك — اسمع زملاءك أو فعّل الإذن من المتصفح';
      this.emit();
    }
  }

  private reconcilePeers(): void {
    if (!this.roomMicEnabled || !this.localUid) return;

    // Remove peers no longer in room
    for (const uid of this.peers.keys()) {
      if (!this.knownPeerUids.has(uid)) {
        this.closePeer(uid);
      }
    }

    // Create connections for new peers
    for (const remoteUid of this.knownPeerUids) {
      if (!this.peers.has(remoteUid)) {
        const entry = this.createPeerConnection(remoteUid);
        // Lexicographically smaller UID initiates the SDP offer to prevent glare
        if (this.localUid < remoteUid) {
          void this.sendOffer(remoteUid, entry);
        }
      }
    }
  }

  private createPeerConnection(remoteUid: string): PeerConnEntry {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    const remoteAudio = document.createElement('audio');
    remoteAudio.autoplay = true;
    remoteAudio.setAttribute('playsinline', 'true');
    remoteAudio.style.display = 'none';
    document.body.appendChild(remoteAudio);

    const entry: PeerConnEntry = {
      pc,
      remoteAudio,
      pendingIce: [],
      remoteDescSet: false,
      makingOffer: false,
    };
    this.peers.set(remoteUid, entry);

    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.ontrack = (ev) => {
      if (ev.streams && ev.streams[0]) {
        remoteAudio.srcObject = ev.streams[0];
        void remoteAudio.play().catch(() => {
          // autoplay may need gesture already unlocked during gameplay
        });
      }
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate && this.roomMicEnabled) {
        void this.sendSignal(remoteUid, 'ice', JSON.stringify(ev.candidate.toJSON()));
      }
    };

    pc.onconnectionstatechange = () => {
      this.updateDerivedStatus();
      this.emit();
    };

    pc.oniceconnectionstatechange = () => {
      this.updateDerivedStatus();
      this.emit();
    };

    return entry;
  }

  private async sendOffer(remoteUid: string, entry: PeerConnEntry): Promise<void> {
    if (entry.makingOffer || !this.roomMicEnabled) return;
    try {
      entry.makingOffer = true;
      const offer = await entry.pc.createOffer({ offerToReceiveAudio: true });
      await entry.pc.setLocalDescription(offer);
      if (entry.pc.localDescription) {
        await this.sendSignal(remoteUid, 'offer', JSON.stringify(entry.pc.localDescription));
      }
    } catch {
      // ignore transient negotiation errors
    } finally {
      entry.makingOffer = false;
    }
  }

  private async handleIncomingSignal(
    signalId: string,
    msg: { senderUid: string; kind: 'offer' | 'answer' | 'ice'; payload: string },
  ): Promise<void> {
    if (!this.roomId || !this.roomMicEnabled || !msg.senderUid) return;

    // Delete consumed signal document cleanly
    deleteDoc(doc(db, 'rooms', this.roomId, 'signals', signalId)).catch(() => {
      // ignore cleanup failures
    });

    let entry = this.peers.get(msg.senderUid);
    if (!entry) {
      entry = this.createPeerConnection(msg.senderUid);
    }

    try {
      const parsed = JSON.parse(msg.payload);
      if (msg.kind === 'offer') {
        await entry.pc.setRemoteDescription(new RTCSessionDescription(parsed));
        entry.remoteDescSet = true;
        await this.flushPendingIce(entry);
        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        if (entry.pc.localDescription) {
          await this.sendSignal(
            msg.senderUid,
            'answer',
            JSON.stringify(entry.pc.localDescription),
          );
        }
      } else if (msg.kind === 'answer') {
        if (entry.pc.signalingState === 'have-local-offer') {
          await entry.pc.setRemoteDescription(new RTCSessionDescription(parsed));
          entry.remoteDescSet = true;
          await this.flushPendingIce(entry);
        }
      } else if (msg.kind === 'ice') {
        if (entry.remoteDescSet) {
          await entry.pc.addIceCandidate(new RTCIceCandidate(parsed));
        } else {
          entry.pendingIce.push(parsed as RTCIceCandidateInit);
        }
      }
      this.updateDerivedStatus();
      this.emit();
    } catch {
      // ignore malformed / stale SDP
    }
  }

  private async flushPendingIce(entry: PeerConnEntry): Promise<void> {
    const queue = entry.pendingIce.splice(0, entry.pendingIce.length);
    for (const cand of queue) {
      try {
        await entry.pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // ignore stale ICE
      }
    }
  }

  private async sendSignal(
    targetUid: string,
    kind: 'offer' | 'answer' | 'ice',
    payload: string,
  ): Promise<void> {
    if (!this.roomId || !this.localUid || !this.roomMicEnabled) return;
    if (payload.length > 7900) return;
    const sigId = `sig_${Date.now()}_${Math.floor(Math.random() * 1000000)}`;
    try {
      await setDoc(doc(db, 'rooms', this.roomId, 'signals', sigId), {
        roomId: this.roomId,
        senderUid: this.localUid,
        targetUid,
        kind,
        payload,
        createdAt: serverTimestamp(),
      });
    } catch {
      // ignore transient signaling drop (e.g. host toggled mic off mid-handshake)
    }
  }

  private updateDerivedStatus(): void {
    if (!this.roomId) {
      this.status = 'off';
      return;
    }
    if (!this.roomMicEnabled) {
      this.status = 'disabled_by_host';
      return;
    }
    if (this.errorAr) {
      this.status = 'error';
      return;
    }
    this.status = 'connected';
  }

  private closePeer(uid: string): void {
    const entry = this.peers.get(uid);
    if (!entry) return;
    entry.pc.onicecandidate = null;
    entry.pc.ontrack = null;
    entry.pc.onconnectionstatechange = null;
    entry.pc.oniceconnectionstatechange = null;
    entry.pc.close();
    entry.remoteAudio.srcObject = null;
    entry.remoteAudio.remove();
    this.peers.delete(uid);
  }

  private teardownConnections(): void {
    if (this.signalUnsub) {
      this.signalUnsub();
      this.signalUnsub = null;
    }
    this.processedSignalIds.clear();
    for (const uid of [...this.peers.keys()]) {
      this.closePeer(uid);
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.teardownConnections();
  }
}
