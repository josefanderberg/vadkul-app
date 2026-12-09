import { describe, expect, it } from 'vitest';
import { väljarRadInfo, väljarRadTid } from './valjarRad';

describe('väljarlistans rad (VADKUL#424, webbens #376)', () => {
    it('tidskolumnen: klockslaget, tom utan klockslag', () => {
        const t = new Date(2026, 11, 9, 19, 5).toISOString();
        expect(väljarRadTid({ time: t, hasSpecificTime: true })).toBe('19:05');
        expect(väljarRadTid({ time: t, hasSpecificTime: false })).toBe('');
        expect(väljarRadTid({ time: 'trasig', hasSpecificTime: true })).toBe('');
    });
    it('arrangören, annars kategorin (webbens groupRowMeta)', () => {
        expect(väljarRadInfo({ hostName: '  Växjö   Teater ' }, 'Scen', '160 kr')).toEqual({ vem: 'Växjö Teater', pris: '160 kr' });
        expect(väljarRadInfo({}, 'Scen', null)).toEqual({ vem: 'Scen', pris: null });
    });
});
