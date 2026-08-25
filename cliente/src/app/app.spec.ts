import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { LayoutComponent } from './components/layout/layout.component';
import { HeaderComponent } from './components/header/header.component';
import { MenuComponent } from './components/menu/menu.component';
import { FooterComponent } from './components/footer/footer.component';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App, LayoutComponent, HeaderComponent, MenuComponent, FooterComponent],
      providers: [
        provideRouter([]), // Fornece os serviços de rota necessários para routerLink
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the main layout structure', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    // Verifica se os componentes principais do layout estão a ser renderizados
    expect(compiled.querySelector('app-header')).not.toBeNull();
    expect(compiled.querySelector('app-menu')).not.toBeNull();
    expect(compiled.querySelector('app-footer')).not.toBeNull();
  });
});
