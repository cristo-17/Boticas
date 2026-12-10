import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { LoginScreen } from './login';
import { errorInterceptor } from '../../core/interceptors/error.interceptor';
import { environment } from '../../../environments/environment';

const LOGIN_URL = `${environment.apiUrl}/auth/login`;

describe('LoginScreen (DIF-01)', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LoginScreen],
      providers: [provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('401 CREDENCIALES_INVALIDAS muestra el error sin contador local de intentos restantes', () => {
    const fixture = TestBed.createComponent(LoginScreen);
    fixture.detectChanges();
    const pantalla = fixture.componentInstance;

    pantalla.form.setValue({ usuario: 'rosa.quispe', password: 'mala', turno: 'Tarde' });
    pantalla.ingresar();

    http.expectOne(LOGIN_URL).flush(
      { error: 'CREDENCIALES_INVALIDAS', mensaje: 'Usuario o contraseña incorrectos' },
      { status: 401, statusText: 'Unauthorized' },
    );
    fixture.detectChanges();

    const banner = fixture.nativeElement.querySelector('.login__error-banner')?.textContent ?? '';
    expect(banner).toContain('Usuario o contraseña incorrectos.');
    expect(banner).not.toContain('Te quedan');
  });

  it('423 CUENTA_BLOQUEADA muestra el mensaje del servidor ("Cuenta bloqueada hasta las HH:MM")', () => {
    const fixture = TestBed.createComponent(LoginScreen);
    fixture.detectChanges();
    const pantalla = fixture.componentInstance;

    pantalla.form.setValue({ usuario: 'rosa.quispe', password: 'mala', turno: 'Tarde' });
    pantalla.ingresar();

    http.expectOne(LOGIN_URL).flush(
      { error: 'CUENTA_BLOQUEADA', mensaje: 'Cuenta bloqueada hasta las 10:15' },
      { status: 423, statusText: 'Locked' },
    );
    fixture.detectChanges();

    const banner = fixture.nativeElement.querySelector('.login__error-banner')?.textContent ?? '';
    expect(banner).toContain('Cuenta bloqueada hasta las 10:15');
    expect(pantalla.cuentaBloqueada()).toBe(true);
  });

  function intentarCon(flush: (req: ReturnType<HttpTestingController['expectOne']>) => void): string {
    const fixture = TestBed.createComponent(LoginScreen);
    fixture.detectChanges();
    const pantalla = fixture.componentInstance;
    pantalla.form.setValue({ usuario: 'rosa.quispe', password: 'buena123', turno: 'Tarde' });
    pantalla.ingresar();
    flush(http.expectOne(LOGIN_URL));
    fixture.detectChanges();
    expect(pantalla.iniciando()).toBe(false);
    return fixture.nativeElement.querySelector('.login__error-banner')?.textContent ?? '';
  }

  it('sin red (status 0) NO dice "contraseña incorrecta": dice que hace falta conexión', () => {
    const banner = intentarCon((r) => r.error(new ProgressEvent('error'), { status: 0 }));
    expect(banner).toContain('Esta acción necesita conexión.');
    expect(banner).not.toContain('contraseña');
  });

  it('un 500 del servidor NO dice "contraseña incorrecta": dice que hubo un error inesperado', () => {
    const banner = intentarCon((r) =>
      r.flush({ error: 'ERROR_INTERNO', mensaje: 'Ocurrió un error inesperado' }, { status: 500, statusText: 'Server Error' }),
    );
    expect(banner).toContain('Ocurrió un error inesperado');
    expect(banner).not.toContain('contraseña');
  });

  it('el botón "Olvidé mi contraseña" muestra el aviso de recuperación con el administrador', () => {
    const fixture = TestBed.createComponent(LoginScreen);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.login__aviso-recuperacion')).toBeNull();
    (el.querySelector('.login__olvide') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('.login__aviso-recuperacion')?.textContent).toContain('administrador');
  });

  it('ADMINISTRADOR: al iniciar sesión muestra selector de modo y elegir Mostrador llama POST /auth/modo', () => {
    const fixture = TestBed.createComponent(LoginScreen);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
    const pantalla = fixture.componentInstance;

    pantalla.form.setValue({ usuario: 'carlos.mendoza', password: 'admin123', turno: 'Mañana' });
    pantalla.ingresar();

    http.expectOne(LOGIN_URL).flush({
      token: 'jwt-admin',
      usuario: {
        id: 2,
        nombre: 'Carlos Mendoza',
        usuario: 'carlos.mendoza',
        rol: 'ADMINISTRADOR',
        rolReal: 'ADMINISTRADOR',
        turno: 'Mañana',
        boticaNombre: 'Botica San Lucas',
        boticaDireccion: null,
      },
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="selector-modo-login"]')).not.toBeNull();
    expect(navegar).not.toHaveBeenCalled();

    (el.querySelector('[data-testid="modo-mostrador"]') as HTMLButtonElement).click();
    const reqModo = http.expectOne(`${environment.apiUrl}/auth/modo`);
    expect(reqModo.request.body).toEqual({ modo: 'MOSTRADOR' });
    reqModo.flush({
      token: 'jwt-mostrador',
      usuario: {
        id: 2,
        nombre: 'Carlos Mendoza',
        usuario: 'carlos.mendoza',
        rol: 'TECNICO',
        rolReal: 'ADMINISTRADOR',
        turno: 'Mañana',
        boticaNombre: 'Botica San Lucas',
        boticaDireccion: null,
      },
    });
    expect(navegar).toHaveBeenCalledWith('/punto-venta');
  });
});
