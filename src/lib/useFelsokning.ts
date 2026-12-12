/** Hooken till felsökningens brytare (lib/felsokning, VADKUL#454). */
import { useSyncExternalStore } from 'react';
import { läsFelsökning, prenumereraFelsökning, type Felsökning } from './felsokning';

export function useFelsökning(): Felsökning {
    return useSyncExternalStore(prenumereraFelsökning, läsFelsökning, läsFelsökning);
}
