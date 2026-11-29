import { describe, expect, it } from 'vitest';
import { onRoad6, road6Cost, ROAD6_TARIFF } from '../src/tolls';
import { ROAD6_LINE } from '../src/road6.gen';

describe('Highway 6 cost', () => {
  it('a drive along the whole central part is 5+ sections, priced from the tariff', () => {
    const c = road6Cost(ROAD6_LINE.slice(0, 990));
    expect(c!.sections).toBeGreaterThanOrEqual(5);
    expect(c!.price).toEqual({ tag: ROAD6_TARIFF.tag[2], video: ROAD6_TARIFF.video[2], casual: ROAD6_TARIFF.casual[2] });
  });
  it('a short hop is billed as up to 3 sections; the reverse direction counts too', () => {
    const part = ROAD6_LINE.slice(420, 470);
    const c = road6Cost(part)!, r = road6Cost([...part].reverse())!;
    expect(c.sections).toBeLessThanOrEqual(3);
    expect(c.price.tag).toBe(ROAD6_TARIFF.tag[0]);
    expect(r.sections).toBe(c.sections);
  });
  it('a road that only crosses the highway costs nothing', () => {
    const mid = ROAD6_LINE[500]!;
    expect(road6Cost([[mid[0] - 0.01, mid[1]], [mid[0], mid[1]], [mid[0] + 0.01, mid[1]]])).toBeNull();
    expect(onRoad6([34.78, 32.08])).toBeNull(); // Tel Aviv is nowhere near it
  });
});

describe.skipIf(!process.env.NODE_USE_ENV_PROXY)('Highway 6 cost on real routes (OSRM)', () => {
  const route = async (a: string, b: string) => ((await (await fetch(`https://router.project-osrm.org/route/v1/driving/${a};${b}?overview=full&geometries=geojson`)).json()) as { routes: { geometry: { coordinates: [number, number][] } }[] }).routes[0]!.geometry.coordinates;
  it('Kiryat Gat → Hadera uses 6 for many sections; Tel Aviv → Jerusalem does not', async () => {
    const kg = road6Cost(await route('34.764,31.610', '34.919,32.437'));
    const tj = road6Cost(await route('34.7818,32.0853', '35.2137,31.7683'));
    console.log('Kiryat Gat→Hadera', JSON.stringify(kg), '| TLV→Jerusalem', JSON.stringify(tj));
    expect(kg!.sections).toBeGreaterThanOrEqual(5);
    expect(tj).toBeNull();
  }, 60000);
});
