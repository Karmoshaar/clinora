import { TestBed } from '@angular/core/testing';

import { Pager, PagerChange, pagerItems } from './pager';

function setup(total: number, pageIndex: number, pageSize = 10) {
  const fixture = TestBed.createComponent(Pager);
  fixture.componentRef.setInput('total', total);
  fixture.componentRef.setInput('pageIndex', pageIndex);
  fixture.componentRef.setInput('pageSize', pageSize);
  const events: PagerChange[] = [];
  fixture.componentInstance.changed.subscribe((e) => events.push(e));
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, events };
}

describe('pagerItems', () => {
  it('shows every page when there are few', () => {
    expect(pagerItems(0, 3)).toEqual([0, 1, 2]);
  });

  it('keeps first, last and the neighbours of the current page, with gaps between', () => {
    expect(pagerItems(5, 20)).toEqual([0, 'gap', 4, 5, 6, 'gap', 19]);
    expect(pagerItems(0, 20)).toEqual([0, 1, 'gap', 19]);
    expect(pagerItems(19, 20)).toEqual([0, 'gap', 18, 19]);
  });
});

describe('Pager', () => {
  it('says which rows are on screen', () => {
    const { el } = setup(25, 1);
    expect(el.querySelector('.range')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      '11 – 20 من 25',
    );
  });

  it('marks the current page and goes to another when it is clicked', () => {
    const { el, events } = setup(25, 0);
    expect(el.querySelector('.page.current')?.textContent?.trim()).toBe('1');
    expect(el.querySelector('.page.current')?.getAttribute('aria-current')).toBe('page');

    el.querySelectorAll<HTMLButtonElement>('.page')[2].click();
    expect(events).toEqual([{ pageIndex: 2, pageSize: 10 }]);
  });

  it('disables previous on the first page and next on the last', () => {
    const first = setup(25, 0);
    expect(
      first.el.querySelector<HTMLButtonElement>('.step[aria-label="الصفحة السابقة"]')!.disabled,
    ).toBe(true);
    TestBed.resetTestingModule();
    const last = setup(25, 2);
    expect(
      last.el.querySelector<HTMLButtonElement>('.step[aria-label="الصفحة التالية"]')!.disabled,
    ).toBe(true);
  });

  it('keeps the first visible row when the page size changes', () => {
    const { fixture, events } = setup(100, 3, 10);
    fixture.componentInstance.setSize(25);
    expect(events).toEqual([{ pageIndex: 1, pageSize: 25 }]);
  });

  it('hides itself when everything fits on one small page', () => {
    const { el } = setup(8, 0);
    expect(el.querySelector('.pager')).toBeNull();
  });
});
