import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AuthService } from './auth.service';
import { ModoVistaService } from './modo-vista.service';
import { Usuario } from '../models/usuario.model';

describe('ModoVistaService', () => {
  const usuario = signal<Usuario | null>(null);

  beforeEach(() => {
    localStorage.removeItem('boticasys.modoMostrador');
    usuario.set(null);
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { usuarioActual: usuario.asReadonly() } }],
    });
  });

  afterEach(() => localStorage.removeItem('boticasys.modoMostrador'));

  it('para ADMINISTRADOR alterna a modo mostrador, cambia rolVisual a TECNICO y persiste en localStorage', () => {
    usuario.set({
      id: 1,
      nombre: 'Carlos Admin',
      usuario: 'carlos',
      rol: 'ADMINISTRADOR',
      turno: 'Mañana',
      boticaNombre: 'B',
      boticaDireccion: null,
    });
    const service = TestBed.inject(ModoVistaService);

    expect(service.modoMostrador()).toBe(false);
    expect(service.rolVisual()).toBe('ADMINISTRADOR');

    service.alternar();
    expect(service.modoMostrador()).toBe(true);
    expect(service.rolVisual()).toBe('TECNICO');
    expect(localStorage.getItem('boticasys.modoMostrador')).toBe('true');

    service.alternar();
    expect(service.modoMostrador()).toBe(false);
    expect(service.rolVisual()).toBe('ADMINISTRADOR');
  });

  it('para TECNICO nunca activa modoMostrador aunque esté guardado en localStorage', () => {
    localStorage.setItem('boticasys.modoMostrador', 'true');
    usuario.set({
      id: 2,
      nombre: 'Rosa Técnico',
      usuario: 'rosa',
      rol: 'TECNICO',
      turno: 'Tarde',
      boticaNombre: 'B',
      boticaDireccion: null,
    });
    const service = TestBed.inject(ModoVistaService);

    expect(service.modoMostrador()).toBe(false);
    expect(service.rolVisual()).toBe('TECNICO');
  });
});
