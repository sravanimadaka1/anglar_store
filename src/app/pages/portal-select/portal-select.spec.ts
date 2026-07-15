import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PortalSelect } from './portal-select';

describe('PortalSelect', () => {
  let component: PortalSelect;
  let fixture: ComponentFixture<PortalSelect>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortalSelect],
    }).compileComponents();

    fixture = TestBed.createComponent(PortalSelect);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
