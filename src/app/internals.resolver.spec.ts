import { TestBed } from '@angular/core/testing';

import { InternalsResolver } from './internals.resolver';

describe('InternalsResolver', () => {
  let resolver: InternalsResolver;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    resolver = TestBed.inject(InternalsResolver);
  });

  it('should be created', () => {
    expect(resolver).toBeTruthy();
  });
});
