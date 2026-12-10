import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SidebarNavComponent } from './sidebar-nav';
import { AuthService } from '../../core/services/auth.service';
import { CajaService } from '../../core/services/caja.service';
import { ConexionService } from '../../core/services/conexion.service';
import { AlertaService } from '../../core/services/alerta.service';

/** RF-03: "Cerrar sesión" del menú lateral cierra la sesión y lleva a /login. */
describe('SidebarNavComponent — cerrar sesión', () => {
  it('el botón llama a cerrarSesion() y navega a /login', async () => {
    let cierres = 0;
    TestBed.configureTestingModule({
      imports: [SidebarNavComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            usuarioActual: signal({ nombre: 'Rosa Quispe', rol: 'TECNICO', turno: 'Tarde' }),
            cerrarSesion: () => (cierres++, of(undefined)),
          },
        },
        { provide: CajaService, useValue: { cajaActual: signal(null) } },
        { provide: ConexionService, useValue: { estado: signal('online') } },
        { provide: AlertaService, useValue: { alertas: signal([]) } },
      ],
    });
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SidebarNavComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const boton = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Cerrar sesión'),
    ) as HTMLButtonElement;
    boton.click();

    expect(cierres).toBe(1);
    expect(navegar).toHaveBeenCalledWith('/login');
  });

  it('muestra el rol activo y agrupa el menú solo cuando hay sección de gestión (ADMINISTRADOR)', async () => {
    const usuario = signal({ nombre: 'Rosa Quispe', rol: 'TECNICO' as 'TECNICO' | 'ADMINISTRADOR', turno: 'Tarde' });
    TestBed.configureTestingModule({
      imports: [SidebarNavComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { usuarioActual: usuario, cerrarSesion: () => of(undefined) } },
        { provide: CajaService, useValue: { cajaActual: signal(null) } },
        { provide: ConexionService, useValue: { estado: signal('online') } },
        { provide: AlertaService, useValue: { alertas: signal([]) } },
      ],
    });
    const fixture = TestBed.createComponent(SidebarNavComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.sidebar-nav__rol')?.textContent?.trim()).toBe('Técnico');
    expect(el.querySelectorAll('.sidebar-nav__grupo-titulo').length).toBe(0);

    usuario.set({ nombre: 'Carlos Admin', rol: 'ADMINISTRADOR', turno: 'Mañana' });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(el.querySelector('.sidebar-nav__rol')?.textContent?.trim()).toBe('Administrador');
    const titulos = [...el.querySelectorAll('.sidebar-nav__grupo-titulo')].map((n) => n.textContent?.trim());
    expect(titulos).toEqual(['Operación', 'Inventario', 'Control']);
  });

  it('alterna el modo compacto y guarda la preferencia en localStorage', async () => {
    localStorage.removeItem('boticasys.sidebarCompacto');
    TestBed.configureTestingModule({
      imports: [SidebarNavComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            usuarioActual: signal({ nombre: 'Rosa Quispe', rol: 'TECNICO', turno: 'Tarde' }),
            cerrarSesion: () => of(undefined),
          },
        },
        { provide: CajaService, useValue: { cajaActual: signal(null) } },
        { provide: ConexionService, useValue: { estado: signal('online') } },
        { provide: AlertaService, useValue: { alertas: signal([]) } },
      ],
    });
    const fixture = TestBed.createComponent(SidebarNavComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList.contains('sidebar-nav--compacto')).toBe(false);

    (host.querySelector('.sidebar-nav__toggle') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(host.classList.contains('sidebar-nav--compacto')).toBe(true);
    expect(localStorage.getItem('boticasys.sidebarCompacto')).toBe('true');
    localStorage.removeItem('boticasys.sidebarCompacto');
  });

  it('el ADMINISTRADOR puede alternar a Modo mostrador llamando a auth.cambiarModo("MOSTRADOR")', async () => {
    const usuario = signal({
      nombre: 'Carlos Admin',
      rol: 'ADMINISTRADOR' as 'ADMINISTRADOR' | 'TECNICO',
      rolReal: 'ADMINISTRADOR' as 'ADMINISTRADOR' | 'TECNICO',
      turno: 'Mañana',
    });
    const cambiarModo = vi.fn(() => {
      usuario.set({ nombre: 'Carlos Admin', rol: 'TECNICO', rolReal: 'ADMINISTRADOR', turno: 'Mañana' });
      return of(usuario());
    });
    TestBed.configureTestingModule({
      imports: [SidebarNavComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { usuarioActual: usuario, cerrarSesion: () => of(undefined), cambiarModo } },
        { provide: CajaService, useValue: { cajaActual: signal(null) } },
        { provide: AlertaService, useValue: { alertas: signal([]) } },
      ],
    });
    const fixture = TestBed.createComponent(SidebarNavComponent);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Catálogo');
    expect(el.textContent).not.toContain('Punto de venta');

    (el.querySelector('.sidebar-nav__modo') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(cambiarModo).toHaveBeenCalledWith('MOSTRADOR');
    expect(el.textContent).not.toContain('Catálogo');
    expect(el.textContent).toContain('Punto de venta');
    expect(el.querySelector('.sidebar-nav__rol')?.textContent?.trim()).toBe('Mostrador');
    expect(navegar).toHaveBeenCalledWith('/punto-venta');
  });
});
