import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ResultHandler } from '@core/http';
import { VisitWorkspace } from './visit-workspace';
import { VisitsApi } from './visits-api';
import { VisitContext } from './visits.models';

const CONTEXT: VisitContext = {
  appointmentId: 2,
  patientName: 'سامر حداد',
  doctorName: 'رنا الخطيب',
  date: '2026-12-02',
  startTime: '10:30',
  canRecord: true,
  isOwnDoctor: true,
  consultationFee: 20,
  alerts: [{ type: 'Allergy', name: 'حساسية البنسلين' }],
  history: [{ tooth: 36, service: 'حشوة ضوئية', date: '2026-09-03' }],
  visit: null,
};

function setup(over: Partial<VisitContext> = {}, create = vi.fn().mockReturnValue(of({}))) {
  const api = {
    context: vi.fn().mockReturnValue(of({ ...CONTEXT, ...over })),
    services: () => of([{ id: 2, name: 'علاج عصب', price: 90 }]),
    create,
    updateNotes: vi.fn(),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: VisitsApi, useValue: api },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: new Map([['appointmentId', '2']]) } },
      },
      {
        provide: ResultHandler,
        useValue: {
          success: vi.fn(),
          message: (e: HttpErrorResponse, f: string) => e.error?.detail ?? f,
        },
      },
      { provide: MatDialog, useValue: { open: () => ({ afterClosed: () => of(true) }) } },
    ],
  });
  const fixture = TestBed.createComponent(VisitWorkspace);
  fixture.detectChanges();
  const screen = fixture.componentInstance;
  const el = fixture.nativeElement as HTMLElement;
  const addRootCanal = (tooth: number | null) => {
    screen.tooth.set(tooth);
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('.picker button')!.click();
    fixture.detectChanges();
  };
  return { fixture, screen, el, api, create, addRootCanal };
}

describe('VisitWorkspace', () => {
  it('warns about allergies before anything else', () => {
    const { el } = setup();
    expect(el.querySelector('.allergy')?.textContent).toContain('حساسية البنسلين');
  });

  it('adds treatments on a tooth or in general, takes the catalogue price and previews the total', () => {
    const { screen, el, addRootCanal } = setup();
    addRootCanal(46);
    addRootCanal(null);
    expect(screen.items().map((i) => [i.toothNumber, i.unitPrice])).toEqual([
      [46, 90],
      [null, 90],
    ]);
    expect(screen.estimate()).toBe(200);
    expect(el.textContent).toContain('الإجمالي التقديري');
    expect(screen.chartProcedures().some((p) => p.tooth === 46)).toBe(true);
  });

  it('will not save without a diagnosis, says why by the button and focuses the field', () => {
    const { fixture, el, screen, create } = setup();
    document.body.appendChild(el);
    screen.save();
    fixture.detectChanges();

    expect(create).not.toHaveBeenCalled();
    expect(el.querySelector('.submit-error')?.textContent).toContain('اكتب التشخيص');
    expect(document.activeElement?.getAttribute('formcontrolname')).toBe('diagnosis');

    screen.notesForm.controls.diagnosis.setValue('تسوس');
    fixture.detectChanges();
    expect(el.querySelector('.submit-error')).toBeNull();
    el.remove();
  });

  it('sends the visit after confirmation and has nothing unsaved afterwards', () => {
    const { screen, create, addRootCanal } = setup();
    addRootCanal(46);
    screen.notesForm.controls.diagnosis.setValue('  التهاب لب  ');
    expect(screen.hasUnsavedChanges()).toBe(true);

    screen.save();

    expect(create).toHaveBeenCalledWith({
      appointmentId: 2,
      diagnosis: 'التهاب لب',
      notes: null,
      items: [{ serviceId: 2, toothNumber: 46, quantity: 1, unitPrice: 90 }],
    });
    expect(screen.hasUnsavedChanges()).toBe(false);
  });

  it('keeps what was typed and shows the server message when saving fails', () => {
    const create = vi
      .fn()
      .mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({ status: 409, error: { detail: 'لهذا الموعد زيارة موثقة.' } }),
        ),
      );
    const { screen, el, fixture, addRootCanal } = setup({}, create);
    addRootCanal(46);
    screen.notesForm.controls.diagnosis.setValue('تسوس');
    screen.save();
    fixture.detectChanges();

    expect(el.querySelector('.submit-error')?.textContent).toContain('لهذا الموعد زيارة موثقة.');
    expect(screen.items().length).toBe(1);
    expect(screen.notesForm.controls.diagnosis.value).toBe('تسوس');
  });

  it('is view only for someone who is not the doctor of the appointment', () => {
    const { el } = setup({ isOwnDoctor: false });
    expect(el.querySelector('form')).toBeNull();
    expect(el.querySelector('.save')).toBeNull();
    expect(el.textContent).toContain('التوثيق للطبيب صاحب الموعد');
  });

  it('shows a saved visit read only, with the server total', () => {
    const { el } = setup({
      isOwnDoctor: false,
      visit: {
        id: 1,
        diagnosis: 'تسوس عميق',
        notes: null,
        items: [
          { serviceId: 2, serviceName: 'علاج عصب', toothNumber: 36, quantity: 1, unitPrice: 90 },
        ],
        consultationFee: 20,
        total: 110,
        invoiceId: 7,
        invoiceCode: 'INV-7',
      },
    });
    expect(el.textContent).toContain('INV-7');
    expect(el.querySelector('.note.saved a')?.getAttribute('href')).toBe('/invoices/7');
    expect(el.textContent).toContain('إجمالي الفاتورة');
    expect(el.querySelector('.save')).toBeNull();
    expect(el.textContent).not.toContain('تعديل التشخيص');
  });

  it('clears the tooth after adding, and lets quantity and price be corrected on the line', () => {
    const { screen, addRootCanal } = setup();
    addRootCanal(46);
    expect(screen.tooth()).toBeNull();

    screen.setQuantity(0, '3');
    screen.setPrice(0, '50');
    expect(screen.estimate()).toBe(170);
    screen.setQuantity(0, '0');
    screen.setPrice(0, '-5');
    expect(screen.items()[0]).toMatchObject({ quantity: 1, unitPrice: 0 });
  });

  it('says next to the button what is still missing', () => {
    const { el, screen, fixture } = setup();
    expect(el.querySelector('.save-bar .missing')?.textContent).toContain('ينقص التشخيص');
    screen.notesForm.controls.diagnosis.setValue('تسوس');
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    expect(el.querySelector('.save-bar .missing')).toBeNull();
  });
});
