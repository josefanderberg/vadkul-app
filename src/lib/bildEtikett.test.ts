import { describe, expect, it } from 'vitest';
import { bildRad, klockslag, tidKvar } from './bildEtikett';

const NU = new Date(2026, 11, 9, 18, 0).getTime();
const MIN = 60_000;
const om = (min: number, over: Record<string, unknown> = {}) => ({
    time: new Date(NU + min * MIN).toISOString(),
    hasSpecificTime: true,
    ...over,
});

describe('tidKvar (webbens labelTimeLeft)', () => {
    it('fem minuters steg avrundat nedåt, timmar med rest', () => {
        expect(tidKvar(om(47), NU)).toEqual({ text: 'om 45 min', snart: true });
        expect(tidKvar(om(3), NU)).toEqual({ text: 'nu', snart: true });
        expect(tidKvar(om(75), NU)).toEqual({ text: 'om 1 h 15', snart: true });
        expect(tidKvar(om(120), NU)).toEqual({ text: 'om 2 h', snart: true });
        expect(tidKvar(om(190), NU)).toEqual({ text: 'om 3 h', snart: false });
        expect(tidKvar(om(400), NU)).toBeNull();
    });
    it('pågår en timme efter start, aldrig utan klockslag', () => {
        expect(tidKvar(om(-30), NU)).toEqual({ text: 'pågår', snart: true });
        expect(tidKvar(om(-61), NU)).toBeNull();
        expect(tidKvar(om(30, { hasSpecificTime: false }), NU)).toBeNull();
    });
});

describe('bildRad (webbens labelTimeWithInfo för bildbrickan, #425)', () => {
    it('idag: tidschipet, Gratis som chip och arrangören efter', () => {
        expect(bildRad({ ...om(47), hostName: '  Växjö  Teater ', price: 'Fri entré' }, NU, false))
            .toEqual({ chip: 'om 45 min', gratis: true, efter: 'Växjö Teater' });
    });
    it('priset efter arrangören när det inte är gratis', () => {
        expect(bildRad({ ...om(30), hostName: 'Pustervik', price: '160:-' }, NU, false))
            .toEqual({ chip: 'om 30 min', gratis: false, efter: 'Pustervik · 160 kr' });
    });
    it('andra dagar: klockslaget som chip', () => {
        const e = { time: new Date(2026, 11, 12, 19, 0).toISOString(), hasSpecificTime: true };
        expect(klockslag(e)).toBe('19:00');
        expect(bildRad(e, NU, true)).toEqual({ chip: '19:00', gratis: false, efter: '' });
    });
    it('idag (VADKUL#449): öppen på dagen ger klockslaget, snart vinner', () => {
        expect(bildRad({ ...om(180), hostName: 'Pustervik', price: '160:-' }, NU, true))
            .toEqual({ chip: '21:00', gratis: false, efter: 'Pustervik · 160 kr' });
        expect(bildRad({ ...om(47), price: 'Gratis' }, NU, true)).toEqual({ chip: 'om 45 min', gratis: true, efter: '' });
    });
    it('ingen rad utan något att visa', () => {
        expect(bildRad(om(400), NU, false)).toBeNull();
    });
});
