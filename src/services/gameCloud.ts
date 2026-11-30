import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { SHOP_CATALOG } from '../game/houseLayout';
import type {
  OnlineHostRoomSnapshot,
  OnlinePeerPose,
  OnlineWorldAction,
} from '../game/sceneManager';
import type {
  Difficulty,
  EscapeRouteId,
  GameModeId,
  PlayerPerks,
  PlayerSkinId,
  ShopItemId,
} from '../game/types';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';

export type AccountMode = 'guest' | 'google';

const VALID_SHOP_IDS = new Set<string>(SHOP_CATALOG.map((item) => item.id));
const VALID_SKINS = new Set<PlayerSkinId>(['classic', 'crimson', 'hazmat', 'shadow']);

export interface PlayerCloudProfile {
  mode: AccountMode;
  uid: string;
  displayName: string;
  photoURL: string;
  winsBalance: number;
  totalEscapes: number;
  bestTimeSeconds: number;
  ownedCosmetics: ShopItemId[];
  equippedHijab: boolean;
  equippedSpeedPerk: boolean;
  equippedBackpack: boolean;
  equippedStarterVase: boolean;
  equippedSkin: PlayerSkinId;
}

export interface OnlineRoomRecord {
  roomId: string;
  roomCode: string;
  hostUid: string;
  hostName: string;
  difficulty: Difficulty;
  gameMode: GameModeId;
  status: 'waiting' | 'playing' | 'finished';
  playerCount: number;
  maxPlayers: number;
  day: number;
  outcome: 'none' | 'escaped' | 'caught_final';
  escapeRouteUsed: 'none' | EscapeRouteId;
  hostHijabEquipped: boolean;
  micEnabled: boolean;
  grannyX: number;
  grannyY: number;
  grannyZ: number;
  grannyYaw: number;
  grannyBehavior: 'patrol' | 'investigate' | 'chase' | 'attack_windup' | 'stunned';
  grannyWalkPhase: number;
  grannyStunTimer: number;
  lockPlank: boolean;
  lockWire: boolean;
  lockPadlock: boolean;
  lockMaster: boolean;
  carBattery: boolean;
  carFueled: boolean;
  carKeyInserted: boolean;
  garageDoorOpen: boolean;
  missionFuse: boolean;
  missionSafe: boolean;
  missionCrate: boolean;
  missionClock: boolean;
  missionBoiler: boolean;
  missionChest: boolean;
  missionLore: boolean;
  missionEasterPortrait: boolean;
  missionEasterBellCount: number;
  missionEasterCompleted: boolean;
  openDoorIds: string[];
  pickedItemIds: string[];
  revealedItemIds: string[];
}

export interface OnlineRoomEventDoc {
  id: string;
  senderUid: string;
  senderName: string;
  action: OnlineWorldAction;
}

const GUEST_STORAGE_KEY = 'granny_guest_profile_v1';
const ACCOUNT_CHOSEN_KEY = 'granny_account_chosen_v1';

export function hasChosenAccountMode(): boolean {
  try {
    return localStorage.getItem(ACCOUNT_CHOSEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markAccountModeChosen(): void {
  try {
    localStorage.setItem(ACCOUNT_CHOSEN_KEY, '1');
  } catch {
    // ignore
  }
}

function sanitizeOwnedCosmetics(raw: unknown): ShopItemId[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<ShopItemId>();
  for (const item of raw) {
    if (typeof item === 'string' && VALID_SHOP_IDS.has(item)) {
      unique.add(item as ShopItemId);
    }
  }
  return Array.from(unique);
}

function sanitizeSkin(raw: unknown, owned: ShopItemId[]): PlayerSkinId {
  if (
    typeof raw === 'string' &&
    VALID_SKINS.has(raw as PlayerSkinId) &&
    (raw === 'classic' || owned.includes(`skin_${raw}` as ShopItemId))
  ) {
    return raw as PlayerSkinId;
  }
  return 'classic';
}

export function getPerksFromProfile(profile: PlayerCloudProfile): PlayerPerks {
  return {
    speedBoost: profile.equippedSpeedPerk,
    extraSlot: profile.equippedBackpack,
    starterVase: profile.equippedStarterVase,
  };
}

export function loadGuestProfile(): PlayerCloudProfile {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerCloudProfile>;
      const owned = sanitizeOwnedCosmetics(parsed.ownedCosmetics);
      return {
        mode: 'guest',
        uid: 'guest_local',
        displayName: 'زائر بدون حساب',
        photoURL: '',
        winsBalance: Math.max(0, Math.floor(Number(parsed.winsBalance ?? 0))),
        totalEscapes: Math.max(0, Math.floor(Number(parsed.totalEscapes ?? 0))),
        bestTimeSeconds: Math.max(0, Math.floor(Number(parsed.bestTimeSeconds ?? 0))),
        ownedCosmetics: owned,
        equippedHijab: Boolean(parsed.equippedHijab) && owned.includes('hijab'),
        equippedSpeedPerk: Boolean(parsed.equippedSpeedPerk) && owned.includes('perk_speed'),
        equippedBackpack: Boolean(parsed.equippedBackpack) && owned.includes('perk_backpack'),
        equippedStarterVase:
          Boolean(parsed.equippedStarterVase) && owned.includes('perk_starter_vase'),
        equippedSkin: sanitizeSkin(parsed.equippedSkin, owned),
      };
    }
  } catch {
    // ignore parse failure
  }
  return {
    mode: 'guest',
    uid: 'guest_local',
    displayName: 'زائر بدون حساب',
    photoURL: '',
    winsBalance: 0,
    totalEscapes: 0,
    bestTimeSeconds: 0,
    ownedCosmetics: [],
    equippedHijab: false,
    equippedSpeedPerk: false,
    equippedBackpack: false,
    equippedStarterVase: false,
    equippedSkin: 'classic',
  };
}

export function saveGuestProfile(profile: PlayerCloudProfile): void {
  try {
    localStorage.setItem(
      GUEST_STORAGE_KEY,
      JSON.stringify({
        winsBalance: profile.winsBalance,
        totalEscapes: profile.totalEscapes,
        bestTimeSeconds: profile.bestTimeSeconds,
        ownedCosmetics: profile.ownedCosmetics,
        equippedHijab: profile.equippedHijab,
        equippedSpeedPerk: profile.equippedSpeedPerk,
        equippedBackpack: profile.equippedBackpack,
        equippedStarterVase: profile.equippedStarterVase,
        equippedSkin: profile.equippedSkin,
      }),
    );
  } catch {
    // ignore storage limits
  }
}

export function subscribeAuthUser(cb: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogleAccount(): Promise<PlayerCloudProfile> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  markAccountModeChosen();
  return ensureGoogleUserProfile(user);
}

export async function signOutGoogleAccount(): Promise<void> {
  await signOut(auth);
}

export async function ensureGoogleUserProfile(user: User): Promise<PlayerCloudProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const owned = sanitizeOwnedCosmetics(data.ownedCosmetics);
      const profile: PlayerCloudProfile = {
        mode: 'google',
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'ناجٍ شجاع').slice(0, 40),
        photoURL: String(data.photoURL || user.photoURL || '').slice(0, 500),
        winsBalance: Number(data.winsBalance ?? 0),
        totalEscapes: Number(data.totalEscapes ?? 0),
        bestTimeSeconds: Number(data.bestTimeSeconds ?? 0),
        ownedCosmetics: owned,
        equippedHijab: Boolean(data.equippedHijab) && owned.includes('hijab'),
        equippedSpeedPerk: Boolean(data.equippedSpeedPerk) && owned.includes('perk_speed'),
        equippedBackpack: Boolean(data.equippedBackpack) && owned.includes('perk_backpack'),
        equippedStarterVase:
          Boolean(data.equippedStarterVase) && owned.includes('perk_starter_vase'),
        equippedSkin: sanitizeSkin(data.equippedSkin, owned),
      };

      // Backfill new schema fields for legacy accounts created before shop expansion
      const missingNewFields =
        typeof data.equippedSpeedPerk !== 'boolean' ||
        typeof data.equippedBackpack !== 'boolean' ||
        typeof data.equippedStarterVase !== 'boolean' ||
        typeof data.equippedSkin !== 'string';
      if (missingNewFields) {
        await updateDoc(ref, {
          equippedSpeedPerk: profile.equippedSpeedPerk,
          equippedBackpack: profile.equippedBackpack,
          equippedStarterVase: profile.equippedStarterVase,
          equippedSkin: profile.equippedSkin,
          updatedAt: serverTimestamp(),
        });
      }
      return profile;
    }

    const initial: Omit<PlayerCloudProfile, 'mode'> = {
      uid: user.uid,
      displayName: (user.displayName || 'لاعب بيت الجدة').slice(0, 40),
      photoURL: (user.photoURL || '').slice(0, 500),
      winsBalance: 0,
      totalEscapes: 0,
      bestTimeSeconds: 0,
      ownedCosmetics: [],
      equippedHijab: false,
      equippedSpeedPerk: false,
      equippedBackpack: false,
      equippedStarterVase: false,
      equippedSkin: 'classic',
    };
    await setDoc(ref, {
      ...initial,
      updatedAt: serverTimestamp(),
    });
    return { mode: 'google', ...initial };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function recordEscapeVictory(
  profile: PlayerCloudProfile,
  elapsedSeconds: number,
): Promise<PlayerCloudProfile> {
  const cleanSeconds = Math.max(1, Math.min(86400, Math.round(elapsedSeconds)));
  const nextBest =
    profile.bestTimeSeconds === 0
      ? cleanSeconds
      : Math.min(profile.bestTimeSeconds, cleanSeconds);

  const nextProfile: PlayerCloudProfile = {
    ...profile,
    winsBalance: Math.min(9999, profile.winsBalance + 1),
    totalEscapes: Math.min(9999, profile.totalEscapes + 1),
    bestTimeSeconds: nextBest,
  };

  if (profile.mode === 'guest') {
    saveGuestProfile(nextProfile);
    return nextProfile;
  }

  const path = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      winsBalance: nextProfile.winsBalance,
      totalEscapes: nextProfile.totalEscapes,
      bestTimeSeconds: nextProfile.bestTimeSeconds,
      updatedAt: serverTimestamp(),
    });
    return nextProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function purchaseShopItem(
  profile: PlayerCloudProfile,
  itemId: ShopItemId,
): Promise<PlayerCloudProfile> {
  if (profile.ownedCosmetics.includes(itemId)) {
    return profile;
  }
  const entry = SHOP_CATALOG.find((c) => c.id === itemId);
  if (!entry) {
    throw new Error('عنصر غير موجود في المتجر');
  }
  if (profile.winsBalance < entry.price) {
    throw new Error(`تحتاج إلى ${entry.price} تختيمة لشراء ${entry.nameAr}`);
  }

  const nextOwned: ShopItemId[] = [...profile.ownedCosmetics, itemId];
  const nextProfile: PlayerCloudProfile = {
    ...profile,
    winsBalance: profile.winsBalance - entry.price,
    ownedCosmetics: nextOwned,
    equippedHijab: itemId === 'hijab' ? true : profile.equippedHijab,
    equippedSpeedPerk: itemId === 'perk_speed' ? true : profile.equippedSpeedPerk,
    equippedBackpack: itemId === 'perk_backpack' ? true : profile.equippedBackpack,
    equippedStarterVase:
      itemId === 'perk_starter_vase' ? true : profile.equippedStarterVase,
    equippedSkin: entry.skinId ? entry.skinId : profile.equippedSkin,
  };

  if (profile.mode === 'guest') {
    saveGuestProfile(nextProfile);
    return nextProfile;
  }

  const path = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      winsBalance: nextProfile.winsBalance,
      ownedCosmetics: nextProfile.ownedCosmetics,
      equippedHijab: nextProfile.equippedHijab,
      equippedSpeedPerk: nextProfile.equippedSpeedPerk,
      equippedBackpack: nextProfile.equippedBackpack,
      equippedStarterVase: nextProfile.equippedStarterVase,
      equippedSkin: nextProfile.equippedSkin,
      updatedAt: serverTimestamp(),
    });
    return nextProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleShopEquip(
  profile: PlayerCloudProfile,
  itemId: ShopItemId,
): Promise<PlayerCloudProfile> {
  if (!profile.ownedCosmetics.includes(itemId)) {
    return profile;
  }

  const entry = SHOP_CATALOG.find((c) => c.id === itemId);
  let nextProfile: PlayerCloudProfile = { ...profile };
  if (itemId === 'hijab') {
    nextProfile.equippedHijab = !profile.equippedHijab;
  } else if (itemId === 'perk_speed') {
    nextProfile.equippedSpeedPerk = !profile.equippedSpeedPerk;
  } else if (itemId === 'perk_backpack') {
    nextProfile.equippedBackpack = !profile.equippedBackpack;
  } else if (itemId === 'perk_starter_vase') {
    nextProfile.equippedStarterVase = !profile.equippedStarterVase;
  } else if (entry?.skinId) {
    nextProfile.equippedSkin =
      profile.equippedSkin === entry.skinId ? 'classic' : entry.skinId;
  }

  if (profile.mode === 'guest') {
    saveGuestProfile(nextProfile);
    return nextProfile;
  }

  const path = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      equippedHijab: nextProfile.equippedHijab,
      equippedSpeedPerk: nextProfile.equippedSpeedPerk,
      equippedBackpack: nextProfile.equippedBackpack,
      equippedStarterVase: nextProfile.equippedStarterVase,
      equippedSkin: nextProfile.equippedSkin,
      updatedAt: serverTimestamp(),
    });
    return nextProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================================
// CO-OP ONLINE MULTIPLAYER ROOMS (FIRESTORE)
// =========================================================================

function generateRoomIdAndCode(): { roomId: string; roomCode: string } {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return {
    roomId: `room_${code}`,
    roomCode: code,
  };
}

export async function createOnlineRoom(
  profile: PlayerCloudProfile,
  difficulty: Difficulty,
  initialHostSnap: OnlineHostRoomSnapshot,
  micEnabled = false,
  gameMode: GameModeId = 'classic',
): Promise<OnlineRoomRecord> {
  const { roomId, roomCode } = generateRoomIdAndCode();
  const path = `rooms/${roomId}`;
  const roomDoc: OnlineRoomRecord = {
    roomId,
    roomCode,
    hostUid: profile.uid,
    hostName: profile.displayName.slice(0, 40),
    difficulty,
    gameMode,
    status: 'waiting',
    playerCount: 1,
    maxPlayers: 4,
    day: initialHostSnap.day,
    outcome: 'none',
    escapeRouteUsed: 'none',
    hostHijabEquipped: profile.equippedHijab,
    micEnabled,
    grannyX: initialHostSnap.granny.x,
    grannyY: initialHostSnap.granny.y,
    grannyZ: initialHostSnap.granny.z,
    grannyYaw: initialHostSnap.granny.yaw,
    grannyBehavior: initialHostSnap.granny.state,
    grannyWalkPhase: initialHostSnap.granny.walkPhase,
    grannyStunTimer: initialHostSnap.granny.stunTimer,
    lockPlank: initialHostSnap.locks.plank,
    lockWire: initialHostSnap.locks.wire,
    lockPadlock: initialHostSnap.locks.padlock,
    lockMaster: initialHostSnap.locks.master,
    carBattery: initialHostSnap.car.batteryInstalled,
    carFueled: initialHostSnap.car.fueled,
    carKeyInserted: initialHostSnap.car.keyInserted,
    garageDoorOpen: initialHostSnap.car.garageDoorOpen,
    missionFuse: initialHostSnap.missions.fuseInstalled,
    missionSafe: initialHostSnap.missions.safeOpened,
    missionCrate: initialHostSnap.missions.crateOpened,
    missionClock: initialHostSnap.missions.clockFixed,
    missionBoiler: initialHostSnap.missions.boilerFixed,
    missionChest: initialHostSnap.missions.chestMelted,
    missionLore: initialHostSnap.missions.loreFound,
    missionEasterPortrait: initialHostSnap.missions.easterPortrait,
    missionEasterBellCount: initialHostSnap.missions.easterBellCount,
    missionEasterCompleted: initialHostSnap.missions.easterCompleted,
    openDoorIds: initialHostSnap.openDoorIds.slice(0, 30),
    pickedItemIds: initialHostSnap.pickedItemIds.slice(0, 20),
    revealedItemIds: initialHostSnap.revealedItemIds.slice(0, 20),
  };

  try {
    await setDoc(doc(db, 'rooms', roomId), {
      ...roomDoc,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'rooms', roomId, 'players', profile.uid), {
      roomId,
      uid: profile.uid,
      displayName: profile.displayName.slice(0, 40),
      x: -8.5,
      y: 0,
      z: -8.5,
      yaw: -Math.PI / 2,
      isCrouching: false,
      isHidden: false,
      flashlightOn: true,
      heldItem: '',
      skinId: profile.equippedSkin,
      isCaged: false,
      isDowned: false,
      updatedAt: serverTimestamp(),
    });
    return roomDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinOnlineRoom(
  profile: PlayerCloudProfile,
  codeOrRoomId: string,
): Promise<OnlineRoomRecord> {
  const normalized = codeOrRoomId.trim().toUpperCase().replace(/^ROOM_/, '');
  const roomId = `room_${normalized}`;
  const path = `rooms/${roomId}`;

  try {
    let roomSnap = await getDoc(doc(db, 'rooms', roomId));
    if (!roomSnap.exists()) {
      const q = query(
        collection(db, 'rooms'),
        where('status', '==', 'waiting'),
        limit(20),
      );
      const list = await getDocs(q);
      const match = list.docs.find(
        (d) => String(d.data().roomCode).toUpperCase() === normalized,
      );
      if (!match) {
        throw new Error('لم يتم العثور على الغرفة أو أنها غير متاحة حالياً');
      }
      roomSnap = match;
    }

    const data = roomSnap.data() as OnlineRoomRecord;
    if (data.status !== 'waiting') {
      throw new Error('بدأت المباراة في هذه الغرفة بالفعل');
    }
    if (data.playerCount >= data.maxPlayers) {
      throw new Error('الغرفة ممتلئة بالكامل');
    }

    const playerRef = doc(db, 'rooms', data.roomId, 'players', profile.uid);
    const existingPlayer = await getDoc(playerRef);
    await setDoc(playerRef, {
      roomId: data.roomId,
      uid: profile.uid,
      displayName: profile.displayName.slice(0, 40),
      x: -8.5,
      y: 0,
      z: -8.5,
      yaw: -Math.PI / 2,
      isCrouching: false,
      isHidden: false,
      flashlightOn: true,
      heldItem: '',
      skinId: profile.equippedSkin,
      isCaged: false,
      isDowned: false,
      updatedAt: serverTimestamp(),
    });

    if (!existingPlayer.exists() && data.hostUid !== profile.uid) {
      await updateDoc(doc(db, 'rooms', data.roomId), {
        playerCount: data.playerCount + 1,
        updatedAt: serverTimestamp(),
      });
    }

    return data;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('الغرفة') || error.message.includes('المباراة'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setRoomMicEnabled(
  roomId: string,
  micEnabled: boolean,
): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      micEnabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeWaitingRooms(
  onRooms: (rooms: OnlineRoomRecord[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'rooms'),
    where('status', '==', 'waiting'),
    limit(12),
  );
  return onSnapshot(
    q,
    (snap) => {
      const rooms = snap.docs.map((d) => d.data() as OnlineRoomRecord);
      onRooms(rooms);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'rooms'),
  );
}

export function subscribeRoom(
  roomId: string,
  onRoom: (room: OnlineRoomRecord | null) => void,
): Unsubscribe {
  const path = `rooms/${roomId}`;
  return onSnapshot(
    doc(db, 'rooms', roomId),
    (snap) => {
      onRoom(snap.exists() ? (snap.data() as OnlineRoomRecord) : null);
    },
    (err) => handleFirestoreError(err, OperationType.GET, path),
  );
}

export function subscribeRoomPlayers(
  roomId: string,
  onPlayers: (players: OnlinePeerPose[]) => void,
): Unsubscribe {
  const path = `rooms/${roomId}/players`;
  const q = query(
    collection(db, 'rooms', roomId, 'players'),
    where('roomId', '==', roomId),
  );
  return onSnapshot(
    q,
    (snap) => {
      const players: OnlinePeerPose[] = snap.docs.map((d) => {
        const x = d.data();
        const skinRaw = String(x.skinId || 'classic') as PlayerSkinId;
        return {
          uid: String(x.uid),
          displayName: String(x.displayName || 'ناجٍ'),
          x: Number(x.x ?? 0),
          y: Number(x.y ?? 0),
          z: Number(x.z ?? 0),
          yaw: Number(x.yaw ?? 0),
          isCrouching: Boolean(x.isCrouching),
          isHidden: Boolean(x.isHidden),
          flashlightOn: Boolean(x.flashlightOn),
          skinId: VALID_SKINS.has(skinRaw) ? skinRaw : 'classic',
          isCaged: Boolean(x.isCaged),
          isDowned: Boolean(x.isDowned),
        };
      });
      onPlayers(players);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

function encodeActionTargetId(act: OnlineWorldAction): string {
  if (act.type === 'ping') {
    const px = Math.round((act.x ?? 0) * 10) / 10;
    const py = Math.round((act.y ?? 0) * 10) / 10;
    const pz = Math.round((act.z ?? 0) * 10) / 10;
    return `${act.targetId}@${px},${py},${pz}`.slice(0, 64);
  }
  if (act.type === 'escape') {
    return act.route === 'car' || act.targetId === 'escape_car'
      ? 'escape_car'
      : 'front_exit';
  }
  return act.targetId.slice(0, 64);
}

function decodeAction(type: OnlineWorldAction['type'], rawTargetId: string): OnlineWorldAction {
  if (type === 'ping') {
    const [pingId, coordStr] = rawTargetId.split('@');
    if (coordStr) {
      const parts = coordStr.split(',').map(Number);
      if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
        return {
          type,
          targetId: pingId,
          x: parts[0],
          y: parts[1],
          z: parts[2],
        };
      }
    }
    return { type, targetId: pingId };
  }
  if (type === 'escape') {
    return {
      type,
      targetId: rawTargetId,
      route: rawTargetId === 'escape_car' ? 'car' : 'door',
    };
  }
  return { type, targetId: rawTargetId };
}

export function subscribeRoomEvents(
  roomId: string,
  onNewEvent: (ev: OnlineRoomEventDoc) => void,
): Unsubscribe {
  const path = `rooms/${roomId}/events`;
  const seen = new Set<string>();
  let initialized = false;
  const q = query(
    collection(db, 'rooms', roomId, 'events'),
    where('roomId', '==', roomId),
  );
  return onSnapshot(
    q,
    (snap) => {
      if (!initialized) {
        snap.docs.forEach((d) => seen.add(d.id));
        initialized = true;
        return;
      }
      for (const change of snap.docChanges()) {
        if (change.type === 'added' && !seen.has(change.doc.id)) {
          seen.add(change.doc.id);
          const data = change.doc.data();
          const type = data.type as OnlineWorldAction['type'];
          const rawTargetId = String(data.targetId || '');
          onNewEvent({
            id: change.doc.id,
            senderUid: String(data.senderUid),
            senderName: String(data.senderName || ''),
            action: decodeAction(type, rawTargetId),
          });
        }
      }
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export async function startOnlineMatch(roomId: string): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      status: 'playing',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function pushHostWorldSnapshot(
  roomId: string,
  snap: OnlineHostRoomSnapshot,
): Promise<void> {
  const path = `rooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'rooms', roomId), {
      status: snap.outcome !== 'none' ? 'finished' : 'playing',
      day: snap.day,
      outcome: snap.outcome,
      escapeRouteUsed: snap.escapeRouteUsed,
      grannyX: snap.granny.x,
      grannyY: snap.granny.y,
      grannyZ: snap.granny.z,
      grannyYaw: snap.granny.yaw,
      grannyBehavior: snap.granny.state,
      grannyWalkPhase: snap.granny.walkPhase,
      grannyStunTimer: snap.granny.stunTimer,
      lockPlank: snap.locks.plank,
      lockWire: snap.locks.wire,
      lockPadlock: snap.locks.padlock,
      lockMaster: snap.locks.master,
      carBattery: snap.car.batteryInstalled,
      carFueled: snap.car.fueled,
      carKeyInserted: snap.car.keyInserted,
      garageDoorOpen: snap.car.garageDoorOpen,
      missionFuse: snap.missions.fuseInstalled,
      missionSafe: snap.missions.safeOpened,
      missionCrate: snap.missions.crateOpened,
      missionClock: snap.missions.clockFixed,
      missionBoiler: snap.missions.boilerFixed,
      missionChest: snap.missions.chestMelted,
      missionLore: snap.missions.loreFound,
      missionEasterPortrait: snap.missions.easterPortrait,
      missionEasterBellCount: snap.missions.easterBellCount,
      missionEasterCompleted: snap.missions.easterCompleted,
      openDoorIds: snap.openDoorIds.slice(0, 30),
      pickedItemIds: snap.pickedItemIds.slice(0, 20),
      revealedItemIds: snap.revealedItemIds.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function pushLocalPlayerPose(
  roomId: string,
  profile: PlayerCloudProfile,
  pose: Omit<OnlinePeerPose, 'uid' | 'displayName'>,
  heldItem: string | null,
): Promise<void> {
  try {
    await setDoc(doc(db, 'rooms', roomId, 'players', profile.uid), {
      roomId,
      uid: profile.uid,
      displayName: profile.displayName.slice(0, 40),
      x: pose.x,
      y: pose.y,
      z: pose.z,
      yaw: pose.yaw,
      isCrouching: pose.isCrouching,
      isHidden: pose.isHidden,
      flashlightOn: pose.flashlightOn,
      heldItem: (heldItem || '').slice(0, 32),
      skinId: profile.equippedSkin,
      isCaged: Boolean(pose.isCaged),
      isDowned: Boolean(pose.isDowned),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore transient frame-sync drops silently
  }
}

export async function sendOnlineRoomEvent(
  roomId: string,
  profile: PlayerCloudProfile,
  act: OnlineWorldAction,
): Promise<void> {
  const evId = `ev_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
  const path = `rooms/${roomId}/events/${evId}`;
  try {
    await setDoc(doc(db, 'rooms', roomId, 'events', evId), {
      roomId,
      senderUid: profile.uid,
      senderName: profile.displayName.slice(0, 40),
      type: act.type,
      targetId: encodeActionTargetId(act),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function leaveOnlineRoom(
  roomId: string,
  uid: string,
  room: OnlineRoomRecord | null,
): Promise<void> {
  try {
    if (room && room.hostUid === uid && room.status === 'waiting') {
      await deleteDoc(doc(db, 'rooms', roomId));
      return;
    }
    await deleteDoc(doc(db, 'rooms', roomId, 'players', uid));
    if (room && room.status === 'waiting' && room.playerCount > 1) {
      await updateDoc(doc(db, 'rooms', roomId), {
        playerCount: room.playerCount - 1,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // ignore cleanup failures on leave
  }
}

export function roomRecordToHostSnapshot(r: OnlineRoomRecord): OnlineHostRoomSnapshot {
  return {
    day: r.day,
    gameMode: r.gameMode ?? 'classic',
    outcome: r.outcome,
    escapeRouteUsed: r.escapeRouteUsed ?? 'none',
    granny: {
      x: r.grannyX,
      y: r.grannyY,
      z: r.grannyZ,
      yaw: r.grannyYaw,
      state: r.grannyBehavior,
      walkPhase: r.grannyWalkPhase,
      stunTimer: r.grannyStunTimer,
    },
    locks: {
      plank: r.lockPlank,
      wire: r.lockWire,
      padlock: r.lockPadlock,
      master: r.lockMaster,
    },
    car: {
      batteryInstalled: Boolean(r.carBattery),
      fueled: Boolean(r.carFueled),
      keyInserted: Boolean(r.carKeyInserted),
      garageDoorOpen: Boolean(r.garageDoorOpen),
    },
    missions: {
      fuseInstalled: r.missionFuse,
      safeOpened: r.missionSafe,
      crateOpened: r.missionCrate,
      clockFixed: r.missionClock,
      boilerFixed: r.missionBoiler,
      chestMelted: r.missionChest,
      loreFound: r.missionLore,
      easterPortrait: Boolean(r.missionEasterPortrait),
      easterBellCount: Number(r.missionEasterBellCount ?? 0),
      easterCompleted: Boolean(r.missionEasterCompleted),
    },
    openDoorIds: r.openDoorIds ?? [],
    pickedItemIds: r.pickedItemIds ?? [],
    revealedItemIds: r.revealedItemIds ?? [],
  };
}
