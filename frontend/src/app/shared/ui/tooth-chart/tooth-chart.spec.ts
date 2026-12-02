import { TestBed } from '@angular/core/testing';

import { isValidFdi, layoutTeeth, toothName } from './teeth';
import { ToothChart, ToothProcedure } from './tooth-chart';

const HISTORY: ToothProcedure[] = [
  { tooth: 36, service: 'حشوة ضوئية', date: '2026-09-03' },
  { tooth: 36, service: 'علاج عصب', date: '2026-11-22' },
  { tooth: 75, service: 'قلع', date: '2026-10-01' },
];

function setup() {
  const fixture = TestBed.createComponent(ToothChart);
  fixture.componentRef.setInput('procedures', HISTORY);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const tooth = (n: number) => el.querySelector<SVGGElement>(`[data-tooth="${n}"]`)!;
  const click = (n: number) => {
    tooth(n).dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
  };
  return { fixture, el, tooth, click };
}

describe('teeth layout', () => {
  it('has 32 permanent and 20 primary teeth, all valid FDI numbers', () => {
    for (const [dentition, count] of [
      ['permanent', 32],
      ['primary', 20],
    ] as const) {
      const numbers = layoutTeeth(dentition).map((t) => t.number);
      expect(numbers.length).toBe(count);
      expect(new Set(numbers).size).toBe(count);
      expect(numbers.every(isValidFdi)).toBe(true);
    }
    expect([0, 10, 19, 49, 56, 91].some(isValidFdi)).toBe(false);
  });

  it("puts the patient's right side on the left of the screen", () => {
    const teeth = layoutTeeth('permanent');
    const x = (n: number) => teeth.find((t) => t.number === n)!.x;
    expect(x(18)).toBeLessThan(x(11));
    expect(x(11)).toBeLessThan(x(21));
    expect(x(21)).toBeLessThan(x(28));
    expect(x(48)).toBeLessThan(x(31));
  });

  it('names a tooth with its side', () => {
    expect(toothName(36)).toBe('رحى أولى، سفلي أيسر');
    expect(toothName(11)).toBe('قاطع مركزي، علوي أيمن');
    expect(toothName(75)).toBe('رحى ثانية لبني، سفلي أيسر');
  });
});

describe('ToothChart', () => {
  it('colours the treated teeth', () => {
    const { tooth } = setup();
    expect(tooth(36).classList).toContain('treated');
    expect(tooth(37).classList).not.toContain('treated');
  });

  it('selects a tooth from each quadrant, and a second click clears it', () => {
    const { fixture, tooth, click } = setup();
    for (const number of [16, 26, 36, 46]) {
      click(number);
      expect(fixture.componentInstance.selected()).toBe(number);
      expect(tooth(number).getAttribute('aria-pressed')).toBe('true');
    }
    click(46);
    expect(fixture.componentInstance.selected()).toBeNull();
  });

  it('lists what was done on the selected tooth, newest first', () => {
    const { el, click } = setup();
    click(36);
    const rows = Array.from(el.querySelectorAll('.summary li')).map((li) => li.textContent);
    expect(rows[0]).toContain('علاج عصب');
    expect(rows[1]).toContain('حشوة ضوئية');

    click(37);
    expect(el.querySelector('.summary')?.textContent).toContain('لا إجراءات مسجلة');
  });

  it('switches to the primary teeth and drops the old selection', () => {
    const { fixture, tooth, click } = setup();
    click(36);
    fixture.componentInstance.setDentition('primary');
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBeNull();
    expect(tooth(36)).toBeNull();
    expect(tooth(75).classList).toContain('treated');
  });

  it('is one tab stop, moved by the arrows in screen order', () => {
    const { fixture, el, tooth } = setup();
    expect(el.querySelectorAll('.tooth[tabindex="0"]').length).toBe(1);

    tooth(18).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    expect(tooth(17).getAttribute('tabindex')).toBe('0');

    tooth(17).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    fixture.detectChanges();
    expect(tooth(47).getAttribute('tabindex')).toBe('0');

    tooth(47).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(fixture.componentInstance.selected()).toBe(47);
  });
});
