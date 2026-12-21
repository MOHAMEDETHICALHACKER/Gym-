import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  AttendanceRecord,
  calculateFeeUpdate,
  generateInvoiceNumber,
  generateMemberCode,
  MemberSummary,
  PaymentRecord,
  PlanRecord,
  RenewalRecord,
  todayDateKey,
  UserRole,
} from './domain';

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  memberId?: string;
  trainerId?: string;
  photoUrl?: string;
}

export interface TrainerRecord {
  id: string;
  name: string;
  userUid?: string;
  specialty: string;
  experienceYears: number;
  certifications?: string;
  bio?: string;
  availability: string;
  photoUrl?: string;
  active: boolean;
}

export interface StaffRecord {
  id: string;
  uid?: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'RECEPTIONIST' | 'TRAINER';
  active: boolean;
}

export interface ExerciseItem {
  name: string;
  sets: string;
  reps: string;
  rest: string;
}

export interface WorkoutPlanRecord {
  id: string;
  memberId: string;
  memberName?: string;
  ownerUid?: string;
  trainerId?: string;
  trainerName?: string;
  title: string;
  goal?: string;
  schedule?: string;
  exercises: ExerciseItem[];
  instructions?: string;
  progressNotes?: string;
}

export interface MealItem {
  mealName: string;
  timing: string;
  foods: string;
}

export interface DietPlanRecord {
  id: string;
  memberId: string;
  memberName?: string;
  ownerUid?: string;
  trainerId?: string;
  trainerName?: string;
  title: string;
  dailyCalories?: number;
  meals: MealItem[];
  nutritionNotes?: string;
}

export interface EnquiryRecord {
  id: string;
  fullName: string;
  mobile: string;
  email: string;
  age?: number;
  gender?: string;
  address?: string;
  interestedPlan?: string;
  fitnessGoal?: string;
  preferredJoinDate?: string;
  status: 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED';
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  audience: 'ALL' | 'MEMBERS' | 'STAFF' | 'TRAINERS';
  active: boolean;
}

export interface NotificationRecord {
  id: string;
  targetUid?: string;
  title: string;
  message: string;
  category: 'REGISTRATION' | 'PAYMENT' | 'EXPIRY' | 'RENEWAL' | 'ANNOUNCEMENT' | 'SECURITY';
  read: boolean;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetType: string;
  targetId?: string;
  summary: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  createdAt?: unknown;
}

export interface GymSettingsRecord {
  gymName: string;
  tagline: string;
  phone?: string;
  email?: string;
  address?: string;
  openingHours?: string;
  rpoMinutes?: number;
  rtoMinutes?: number;
}

export async function ensureUserProfile(user: User): Promise<UserProfileRecord> {
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as UserProfileRecord;
      return { ...data, uid: user.uid };
    }
    const isAdminEmail =
      Boolean(user.emailVerified) &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const role: UserRole = isAdminEmail ? 'ADMIN' : 'MEMBER';
    const profile: UserProfileRecord = {
      uid: user.uid,
      email: user.email || 'unknown@vishyfitness.local',
      displayName: user.displayName || user.email?.split('@')[0] || 'Member',
      role,
      ...(user.photoURL ? { photoUrl: user.photoURL.slice(0, 500) } : {}),
    };
    await setDoc(userRef, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function logAudit(
  actor: UserProfileRecord,
  action: string,
  targetType: string,
  summary: string,
  severity: 'INFO' | 'WARNING' | 'CRITICAL' = 'INFO',
  targetId?: string
): Promise<void> {
  try {
    await addDoc(collection(db, 'auditLogs'), {
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: action.slice(0, 80),
      targetType: targetType.slice(0, 60),
      ...(targetId ? { targetId: targetId.slice(0, 128) } : {}),
      summary: summary.slice(0, 400),
      severity,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.error('Audit log write skipped:', err);
  }
}

export async function fetchPublicPlans(): Promise<PlanRecord[]> {
  try {
    const q = query(collection(db, 'membershipPlans'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlanRecord, 'id'>) }));
  } catch (err) {
    console.error('Public plans read failed:', err);
    return [];
  }
}

export async function fetchAllPlans(): Promise<PlanRecord[]> {
  try {
    const q = query(collection(db, 'membershipPlans'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PlanRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'membershipPlans');
  }
}

export async function fetchPublicTrainers(): Promise<TrainerRecord[]> {
  try {
    const q = query(collection(db, 'trainers'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrainerRecord, 'id'>) }));
  } catch (err) {
    console.error('Public trainers read failed:', err);
    return [];
  }
}

export async function fetchAllTrainers(): Promise<TrainerRecord[]> {
  try {
    const q = query(collection(db, 'trainers'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TrainerRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'trainers');
  }
}

export async function submitEnquiry(payload: {
  fullName: string;
  mobile: string;
  email: string;
  age?: number;
  gender?: string;
  address?: string;
  interestedPlan?: string;
  fitnessGoal?: string;
  preferredJoinDate?: string;
}): Promise<string> {
  try {
    const clean: Record<string, unknown> = {
      fullName: payload.fullName.trim().slice(0, 120),
      mobile: payload.mobile.trim().slice(0, 20),
      email: payload.email.trim().slice(0, 254),
      status: 'NEW',
      createdAt: serverTimestamp(),
    };
    if (typeof payload.age === 'number' && !Number.isNaN(payload.age)) clean.age = payload.age;
    if (payload.gender) clean.gender = payload.gender;
    if (payload.address?.trim()) clean.address = payload.address.trim().slice(0, 300);
    if (payload.interestedPlan?.trim()) clean.interestedPlan = payload.interestedPlan.trim().slice(0, 100);
    if (payload.fitnessGoal?.trim()) clean.fitnessGoal = payload.fitnessGoal.trim().slice(0, 200);
    if (payload.preferredJoinDate?.trim()) clean.preferredJoinDate = payload.preferredJoinDate.trim().slice(0, 32);
    const ref = await addDoc(collection(db, 'enquiries'), clean);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'enquiries');
  }
}

export async function savePlan(actor: UserProfileRecord, plan: Omit<PlanRecord, 'id'>, existingId?: string): Promise<string> {
  const payload = {
    name: plan.name.trim().slice(0, 100),
    category: plan.category,
    price: Number(plan.price),
    durationDays: Math.round(plan.durationDays),
    description: plan.description.trim().slice(0, 600),
    benefits: plan.benefits.slice(0, 12).map((b) => b.trim().slice(0, 120)).filter(Boolean),
    active: Boolean(plan.active),
  };
  try {
    if (existingId) {
      await updateDoc(doc(db, 'membershipPlans', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      await logAudit(actor, 'UPDATE_PLAN', 'membershipPlans', `Updated plan "${payload.name}"`, 'INFO', existingId);
      return existingId;
    }
    const ref = await addDoc(collection(db, 'membershipPlans'), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAudit(actor, 'CREATE_PLAN', 'membershipPlans', `Created plan "${payload.name}"`, 'INFO', ref.id);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'membershipPlans');
  }
}

export async function deletePlan(actor: UserProfileRecord, planId: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'membershipPlans', planId));
    await logAudit(actor, 'DELETE_PLAN', 'membershipPlans', `Deleted plan "${name}"`, 'WARNING', planId);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `membershipPlans/${planId}`);
  }
}

export async function fetchMembers(role: UserRole, uid: string): Promise<MemberSummary[]> {
  try {
    const col = collection(db, 'members');
    const q =
      role === 'ADMIN' || role === 'RECEPTIONIST'
        ? query(col, limit(100))
        : role === 'TRAINER'
        ? query(col, where('trainerId', '==', uid), limit(100))
        : query(col, where('ownerUid', '==', uid), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemberSummary, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'members');
  }
}

export async function createMember(
  actor: UserProfileRecord,
  input: Omit<MemberSummary, 'id' | 'memberCode'>
): Promise<MemberSummary> {
  const randomSeed = Math.random().toString(36).slice(2, 8).toUpperCase();
  const memberCode = generateMemberCode(new Date().getFullYear(), randomSeed);
  const payload: Record<string, unknown> = {
    memberCode,
    fullName: input.fullName.trim().slice(0, 120),
    mobile: input.mobile.trim().slice(0, 20),
    email: input.email.trim().slice(0, 254),
    startDate: input.startDate,
    expiryDate: input.expiryDate,
    status: input.status || 'ACTIVE',
    pendingFee: Math.max(0, Number(input.pendingFee || 0)),
    totalPaid: Math.max(0, Number(input.totalPaid || 0)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.ownerUid?.trim()) payload.ownerUid = input.ownerUid.trim();
  if (typeof input.age === 'number') payload.age = input.age;
  if (input.gender) payload.gender = input.gender;
  if (input.address?.trim()) payload.address = input.address.trim().slice(0, 300);
  if (input.photoUrl?.trim()) payload.photoUrl = input.photoUrl.trim().slice(0, 500);
  if (input.fitnessGoal?.trim()) payload.fitnessGoal = input.fitnessGoal.trim().slice(0, 120);
  if (input.planId?.trim()) payload.planId = input.planId.trim();
  if (input.planName?.trim()) payload.planName = input.planName.trim().slice(0, 100);
  if (input.trainerId?.trim()) payload.trainerId = input.trainerId.trim();
  if (input.trainerName?.trim()) payload.trainerName = input.trainerName.trim().slice(0, 120);

  try {
    const ref = await addDoc(collection(db, 'members'), payload);
    if (input.planId && input.planName) {
      await addDoc(collection(db, 'memberships'), {
        memberId: ref.id,
        memberCode,
        ...(input.ownerUid ? { ownerUid: input.ownerUid } : {}),
        planId: input.planId,
        planName: input.planName.slice(0, 100),
        price: Number(input.totalPaid || 0) + Number(input.pendingFee || 0),
        startDate: input.startDate,
        expiryDate: input.expiryDate,
        status: 'ACTIVE',
        createdAt: serverTimestamp(),
      });
    }
    await logAudit(actor, 'CREATE_MEMBER', 'members', `Registered ${payload.fullName} (${memberCode})`, 'INFO', ref.id);
    return {
      id: ref.id,
      memberCode,
      ...input,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'members');
  }
}

export async function updateMemberFields(
  actor: UserProfileRecord,
  memberId: string,
  updates: Partial<Omit<MemberSummary, 'id' | 'memberCode'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'members', memberId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    await logAudit(actor, 'UPDATE_MEMBER', 'members', `Updated member ${memberId}`, 'INFO', memberId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `members/${memberId}`);
  }
}

export async function recordAttendance(
  actor: UserProfileRecord,
  member: MemberSummary,
  method: 'QR' | 'MANUAL'
): Promise<AttendanceRecord> {
  const dateKey = todayDateKey();
  const checkInTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const payload: Record<string, unknown> = {
    memberId: member.id,
    memberCode: member.memberCode,
    memberName: member.fullName,
    ...(member.ownerUid ? { ownerUid: member.ownerUid } : {}),
    dateKey,
    checkInTime,
    method,
    recordedBy: actor.uid,
    createdAt: serverTimestamp(),
  };
  try {
    const ref = await addDoc(collection(db, 'attendance'), payload);
    await logAudit(actor, 'CHECK_IN', 'attendance', `${member.fullName} (${method})`, 'INFO', ref.id);
    return {
      id: ref.id,
      memberId: member.id,
      memberCode: member.memberCode,
      memberName: member.fullName,
      ownerUid: member.ownerUid,
      dateKey,
      checkInTime,
      method,
      recordedBy: actor.uid,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'attendance');
  }
}

export async function checkoutAttendance(actor: UserProfileRecord, attendanceId: string): Promise<string> {
  const checkOutTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  try {
    await updateDoc(doc(db, 'attendance', attendanceId), { checkOutTime });
    await logAudit(actor, 'CHECK_OUT', 'attendance', `Checked out record ${attendanceId}`, 'INFO', attendanceId);
    return checkOutTime;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `attendance/${attendanceId}`);
  }
}

export async function fetchAttendance(role: UserRole, uid: string): Promise<AttendanceRecord[]> {
  try {
    const col = collection(db, 'attendance');
    const q =
      role === 'ADMIN' || role === 'RECEPTIONIST'
        ? query(col, orderBy('createdAt', 'desc'), limit(100))
        : query(col, where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'attendance');
  }
}

export async function recordPayment(
  actor: UserProfileRecord,
  member: MemberSummary,
  input: {
    amount: number;
    method: 'CASH' | 'UPI' | 'RAZORPAY' | 'ONLINE';
    type: 'PAYMENT' | 'PARTIAL' | 'REFUND';
    referenceNo?: string;
    notes?: string;
  }
): Promise<PaymentRecord> {
  const dateKey = todayDateKey();
  const invoiceNo = generateInvoiceNumber(dateKey, Math.random().toString(36).slice(2, 6));
  const payload: Record<string, unknown> = {
    invoiceNo,
    memberId: member.id,
    memberCode: member.memberCode,
    memberName: member.fullName,
    ...(member.ownerUid ? { ownerUid: member.ownerUid } : {}),
    ...(member.planName ? { planName: member.planName } : {}),
    amount: Number(input.amount),
    method: input.method,
    type: input.type,
    ...(input.referenceNo?.trim() ? { referenceNo: input.referenceNo.trim().slice(0, 80) } : {}),
    status: input.type === 'REFUND' ? 'REFUNDED' : 'COMPLETED',
    dateKey,
    ...(input.notes?.trim() ? { notes: input.notes.trim().slice(0, 300) } : {}),
    recordedBy: actor.uid,
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'payments'), payload);
    const updatedFees = calculateFeeUpdate(
      member.totalPaid,
      member.pendingFee,
      Number(input.amount),
      input.type
    );
    await updateDoc(doc(db, 'members', member.id), {
      totalPaid: updatedFees.totalPaid,
      pendingFee: updatedFees.pendingFee,
      updatedAt: serverTimestamp(),
    });
    await logAudit(
      actor,
      input.type === 'REFUND' ? 'REFUND_PAYMENT' : 'RECORD_PAYMENT',
      'payments',
      `${invoiceNo} · ${member.fullName} · ${input.type} ${input.amount} (${input.method})`,
      input.type === 'REFUND' ? 'WARNING' : 'INFO',
      ref.id
    );
    return {
      id: ref.id,
      invoiceNo,
      memberId: member.id,
      memberCode: member.memberCode,
      memberName: member.fullName,
      ownerUid: member.ownerUid,
      planName: member.planName,
      amount: Number(input.amount),
      method: input.method,
      type: input.type,
      referenceNo: input.referenceNo,
      status: input.type === 'REFUND' ? 'REFUNDED' : 'COMPLETED',
      dateKey,
      notes: input.notes,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'payments');
  }
}

export async function fetchPayments(role: UserRole, uid: string): Promise<PaymentRecord[]> {
  try {
    const col = collection(db, 'payments');
    const q =
      role === 'ADMIN' || role === 'RECEPTIONIST'
        ? query(col, orderBy('createdAt', 'desc'), limit(100))
        : query(col, where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'payments');
  }
}

export async function createRenewal(
  actor: UserProfileRecord,
  member: MemberSummary,
  extensionDays: number,
  newExpiry: string,
  amount: number,
  status: 'REQUESTED' | 'COMPLETED'
): Promise<RenewalRecord> {
  try {
    const payload: Record<string, unknown> = {
      memberId: member.id,
      memberCode: member.memberCode,
      memberName: member.fullName,
      ...(member.ownerUid ? { ownerUid: member.ownerUid } : {}),
      planName: member.planName || 'Custom Plan',
      previousExpiry: member.expiryDate,
      newExpiry,
      extensionDays,
      amount,
      status,
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, 'renewals'), payload);
    if (status === 'COMPLETED') {
      await updateDoc(doc(db, 'members', member.id), {
        expiryDate: newExpiry,
        status: 'ACTIVE',
        updatedAt: serverTimestamp(),
      });
    }
    await logAudit(actor, 'RENEWAL', 'renewals', `${member.fullName} · ${status} (+${extensionDays} days)`, 'INFO', ref.id);
    return {
      id: ref.id,
      memberId: member.id,
      memberCode: member.memberCode,
      memberName: member.fullName,
      ownerUid: member.ownerUid,
      planName: member.planName || 'Custom Plan',
      previousExpiry: member.expiryDate,
      newExpiry,
      extensionDays,
      amount,
      status,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'renewals');
  }
}

export async function fetchRenewals(role: UserRole, uid: string): Promise<RenewalRecord[]> {
  try {
    const col = collection(db, 'renewals');
    const q =
      role === 'ADMIN' || role === 'RECEPTIONIST'
        ? query(col, orderBy('createdAt', 'desc'), limit(100))
        : query(col, where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RenewalRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'renewals');
  }
}

export async function saveTrainer(actor: UserProfileRecord, trainer: Omit<TrainerRecord, 'id'>): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'trainers'), {
      ...trainer,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAudit(actor, 'CREATE_TRAINER', 'trainers', `Added trainer ${trainer.name}`, 'INFO', ref.id);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'trainers');
  }
}

export async function fetchStaff(): Promise<StaffRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'staff'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StaffRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'staff');
  }
}

export async function saveStaff(actor: UserProfileRecord, staff: Omit<StaffRecord, 'id'>): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'staff'), {
      ...staff,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAudit(actor, 'CREATE_STAFF', 'staff', `Added ${staff.role} ${staff.email}`, 'WARNING', ref.id);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'staff');
  }
}

export async function fetchEnquiries(): Promise<EnquiryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EnquiryRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'enquiries');
  }
}

export async function updateEnquiryStatus(
  actor: UserProfileRecord,
  enquiryId: string,
  status: EnquiryRecord['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), { status });
    await logAudit(actor, 'UPDATE_ENQUIRY', 'enquiries', `Set enquiry ${enquiryId} to ${status}`, 'INFO', enquiryId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `enquiries/${enquiryId}`);
  }
}

export async function fetchWorkoutPlans(role: UserRole, uid: string): Promise<WorkoutPlanRecord[]> {
  try {
    const col = collection(db, 'workoutPlans');
    const q =
      role === 'ADMIN' || role === 'RECEPTIONIST'
        ? query(col, limit(100))
        : role === 'TRAINER'
        ? query(col, where('trainerId', '==', uid), limit(100))
        : query(col, where('ownerUid', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WorkoutPlanRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'workoutPlans');
  }
}

export async function saveWorkoutPlan(
  actor: UserProfileRecord,
  plan: Omit<WorkoutPlanRecord, 'id'>
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'workoutPlans'), {
      ...plan,
      trainerId: actor.uid,
      trainerName: actor.displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAudit(actor, 'CREATE_WORKOUT', 'workoutPlans', `Assigned workout "${plan.title}"`, 'INFO', ref.id);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'workoutPlans');
  }
}

export async function fetchDietPlans(role: UserRole, uid: string): Promise<DietPlanRecord[]> {
  try {
    const col = collection(db, 'dietPlans');
    const q =
      role === 'ADMIN' || role === 'RECEPTIONIST'
        ? query(col, limit(100))
        : role === 'TRAINER'
        ? query(col, where('trainerId', '==', uid), limit(100))
        : query(col, where('ownerUid', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DietPlanRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'dietPlans');
  }
}

export async function saveDietPlan(
  actor: UserProfileRecord,
  plan: Omit<DietPlanRecord, 'id'>
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'dietPlans'), {
      ...plan,
      trainerId: actor.uid,
      trainerName: actor.displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAudit(actor, 'CREATE_DIET', 'dietPlans', `Assigned diet "${plan.title}"`, 'INFO', ref.id);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'dietPlans');
  }
}

export async function fetchAnnouncements(): Promise<AnnouncementRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'announcements'), where('active', '==', true), limit(25)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnnouncementRecord, 'id'>) }));
  } catch (err) {
    console.error('Announcements read error:', err);
    return [];
  }
}

export async function createAnnouncement(
  actor: UserProfileRecord,
  input: Omit<AnnouncementRecord, 'id'>
): Promise<string> {
  try {
    const ref = await addDoc(collection(db, 'announcements'), {
      ...input,
      authorUid: actor.uid,
      createdAt: serverTimestamp(),
    });
    await logAudit(actor, 'ANNOUNCEMENT', 'announcements', `Published "${input.title}"`, 'INFO', ref.id);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'announcements');
  }
}

export async function fetchAuditLogs(): Promise<AuditLogRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'auditLogs');
  }
}

export async function fetchPublicSettings(): Promise<GymSettingsRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    return snap.exists() ? (snap.data() as GymSettingsRecord) : null;
  } catch {
    return null;
  }
}

export async function savePublicSettings(
  actor: UserProfileRecord,
  settings: GymSettingsRecord
): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'public'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
    await logAudit(actor, 'UPDATE_SETTINGS', 'settings', 'Updated gym public configuration', 'WARNING', 'public');
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/public');
  }
}

export async function fetchNotifications(role: UserRole, uid: string): Promise<NotificationRecord[]> {
  try {
    const col = collection(db, 'notifications');
    const q = role === 'ADMIN' ? query(col, limit(30)) : query(col, where('targetUid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) }));
  } catch {
    return [];
  }
}
