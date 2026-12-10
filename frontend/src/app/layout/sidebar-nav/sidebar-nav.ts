import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AlertaService } from '../../core/services/alerta.service';
import { AuthService } from '../../core/services/auth.service';
import { CajaService } from '../../core/services/caja.service';
import { agruparNavItems, etiquetaRol, navItemsDe } from '../nav-items';

const CLAVE_COMPACTO = 'boticasys.sidebarCompacto';

function leerCompacto(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(CLAVE_COMPACTO) === 'true';
  } catch {
    return false;
  }
}

@Component({
  selector: 'app-sidebar-nav',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar-nav.html',
  styleUrl: './sidebar-nav.scss',
  host: { '[class.sidebar-nav--compacto]': 'compacto()' },
})
export class SidebarNavComponent {
  private readonly auth = inject(AuthService);
  private readonly caja = inject(CajaService);
  private readonly alertaService = inject(AlertaService);
  private readonly router = inject(Router);

  readonly usuario = this.auth.usuarioActual;
  readonly compacto = signal<boolean>(leerCompacto());
  readonly cambiandoModo = signal(false);
  readonly esAdmin = computed(() => {
    const u = this.usuario();
    return u !== null && (u.rolReal ?? u.rol) === 'ADMINISTRADOR';
  });
  readonly modoMostrador = computed(() => this.esAdmin() && this.usuario()?.rol === 'TECNICO');
  readonly vistaAdmin = computed(() => this.usuario()?.rol === 'ADMINISTRADOR');
  readonly navItems = computed(() => navItemsDe(this.usuario()?.rol));
  readonly gruposNav = computed(() => agruparNavItems(this.navItems()));
  readonly rolEtiqueta = computed(() =>
    this.modoMostrador() ? 'Mostrador' : etiquetaRol(this.usuario()?.rol),
  );
  readonly cajaActual = this.caja.cajaActual;
  readonly cantidadAlertas = computed(() => this.alertaService.alertas().length);

  readonly iniciales = computed(() => {
    const nombre = this.usuario()?.nombre ?? '';
    return nombre
      .split(' ')
      .map((parte) => parte[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  });

  readonly horaApertura = computed(() => {
    const hora = this.cajaActual()?.horaApertura;
    if (!hora) return null;
    return new Date(hora).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  });

  alternarCompacto(): void {
    const siguiente = !this.compacto();
    this.compacto.set(siguiente);
    try {
      localStorage.setItem(CLAVE_COMPACTO, String(siguiente));
    } catch {
      // Ignorar si el almacenamiento local no está disponible.
    }
  }

  alternarModoMostrador(): void {
    if (this.cambiandoModo()) return;
    const siguiente = this.modoMostrador() ? 'GESTION' : 'MOSTRADOR';
    this.cambiandoModo.set(true);
    this.auth.cambiarModo(siguiente).subscribe({
      next: () => {
        this.cambiandoModo.set(false);
        void this.router.navigateByUrl(siguiente === 'MOSTRADOR' ? '/punto-venta' : '/alertas');
      },
      error: () => this.cambiandoModo.set(false),
    });
  }

  cerrarSesion(): void {
    this.auth.cerrarSesion().subscribe(() => this.router.navigateByUrl('/login'));
  }
}
