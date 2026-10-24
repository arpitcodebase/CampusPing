import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail,
    updateProfile,
  } from 'firebase/auth';
  import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
  import { auth, db } from '../config/firebase';
  import { cancelAllTaskReminders } from './notificationService';
  
  // Turns Firebase error codes into messages a student can understand.
  export function getAuthErrorMessage(error) {
    switch (error?.code) {
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Try logging in.';
      case 'auth/invalid-email':
        return 'That email address is not valid.';
      case 'auth/weak-password':
        return 'That password is too weak. Use at least 8 characters with letters and numbers.';
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Incorrect email or password.';
      case 'auth/user-disabled':
        return 'This account has been disabled.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a few minutes and try again.';
      case 'auth/network-request-failed':
        return 'Network error. Check your internet connection and try again.';
      default:
        return 'Something went wrong. Please try again.';
    }
  }
  
  // Creates users/{uid} if it does not exist yet. Safe to call repeatedly.
  async function ensureUserProfile(user, displayName) {
    const ref = doc(db, 'users', user.uid);
    const snapshot = await getDoc(ref);
    if (snapshot.exists()) return;
    await setDoc(ref, {
      displayName: (displayName || user.displayName || 'Student').slice(0, 50),
      email: user.email.toLowerCase(),
      createdAt: serverTimestamp(),
    });
  }
  
  export async function registerUser({ displayName, email, password }) {
    const cleanName = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();
  
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  
    // The account now exists. If the profile steps fail, they are retried
    // at the next login, so we do not treat that as a registration failure.
    try {
      await updateProfile(credential.user, { displayName: cleanName });
      await ensureUserProfile(credential.user, cleanName);
    } catch (error) {
      console.warn('Profile setup failed; will retry at next login.', error);
    }
    return credential.user;
  }
  
  export async function loginUser({ email, password }) {
    const credential = await signInWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );
    try {
      await ensureUserProfile(credential.user);
    } catch (error) {
      console.warn('Profile check failed.', error);
    }
    return credential.user;
  }
  
  export async function logoutUser() {
    // Do not leave this user's reminders on the phone for the next person.
    try {
      await cancelAllTaskReminders();
    } catch (error) {
      console.warn('Could not cancel reminders on logout', error);
    }
    await signOut(auth);
  }
  
  export async function sendPasswordReset(email) {
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
  }