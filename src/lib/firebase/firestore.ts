import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore/lite';
import { firebaseConfig } from '../config/env';

/**
 * The only place that starts Firebase. A second call returns the same database.
 * Throws when `.env` is not filled in, so call it inside the request and not while the app starts.
 */
export const getDb = () => getFirestore(initializeApp(firebaseConfig));
