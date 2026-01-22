import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoutineEditor } from './routine-editor';

describe('RoutineEditor', () => {
  let component: RoutineEditor;
  let fixture: ComponentFixture<RoutineEditor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoutineEditor]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RoutineEditor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
