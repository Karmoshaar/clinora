import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';

import { Toast } from '@shared/ui/toast';
import { extractErrorMessage } from './problem-details';
import { ResultHandler } from './result-handler';

describe('ResultHandler', () => {
  it('shows server detail then title for 4xx responses', () => {
    const show = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: Toast, useValue: { show } }],
    });
    const handler = TestBed.inject(ResultHandler);

    const errWithDetail = new HttpErrorResponse({
      status: 400,
      error: { title: 'عنوان', detail: 'تفاصيل الخطأ من الخادم.' },
    });
    expect(handler.error(errWithDetail)).toBe('تفاصيل الخطأ من الخادم.');
    expect(show).toHaveBeenCalledWith('تفاصيل الخطأ من الخادم.');

    const errWithTitleOnly = new HttpErrorResponse({
      status: 409,
      error: { title: 'تعارض في البيانات.' },
    });
    expect(extractErrorMessage(errWithTitleOnly)).toBe('تعارض في البيانات.');
  });

  it('uses generic fallback on network (0) or 5xx errors', () => {
    const show = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: Toast, useValue: { show } }],
    });
    const handler = TestBed.inject(ResultHandler);

    const networkErr = new HttpErrorResponse({ status: 0 });
    const serverErr = new HttpErrorResponse({ status: 500, error: { detail: 'Internal stack' } });

    expect(handler.error(networkErr)).toBe('تعذر إكمال الطلب. أعد المحاولة بعد قليل.');
    expect(handler.error(serverErr)).toBe('تعذر إكمال الطلب. أعد المحاولة بعد قليل.');
  });
});
