import { Injectable, computed, inject, signal } from '@angular/core';
import { Rol } from '../models/usuario.model';
import { AuthService } from './auth.service';

const CLAVE_MODO_MOSTRADOR = 'boticasys.modoMostrador';

function leerModoMostrador(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(CLAVE_MODO_MOSTRADOR) === 'true';
  } catch {
    return false;
  }
}

/**
 * Permite que un ADMINISTRADOR alterne temporalmente su vista a "Modo mostrador"
 * (navegación operativa y sin montos globales en el Dashboard) sin cambiar de cuenta
 * ni perder trazabilidad real en sus ventas o caja.
 */
@Injectable({ providedIn: 'root' })
export class ModoVistaService {
  private readonly auth = inject(AuthService);
  private readonly _modoMostrador = signal<boolean>(leerModoMostrador());

  /** Solo está activo cuando el usuario autenticado es ADMINISTRADOR. */
  readonly modoMostrador = computed(
    () => this.auth.usuarioActual()?.rol === 'ADMINISTRADOR' && this._modoMostrador(),
  );

  /** Rol efectivo para presentar la interfaz (TECNICO cuando el admin activa Modo mostrador). */
  readonly rolVisual = computed<Rol | undefined>(() => {
    const rol = this.auth.usuarioActual()?.rol;
    return this.modoMostrador() ? 'TECNICO' : rol;
  });

  alternar(): void {
    this.establecer(!this._modoMostrador());
  }

  establecer(activo: boolean): void {
    this._modoMostrador.set(activo);
    try {
      localStorage.setItem(CLAVE_MODO_MOSTRADOR, String(activo));
    } catch {
      // Ignorar si el almacenamiento local no está disponible.
    }
  }
}
