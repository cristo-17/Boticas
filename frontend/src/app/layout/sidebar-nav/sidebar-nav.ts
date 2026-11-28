import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ButtonComponent } from '../../shared/components/button/button';
import { AlertaService } from '../../core/services/alerta.service';
import { AuthService } from '../../core/services/auth.service';
import { CajaService } from '../../core/services/caja.service';
import { ConexionService } from '../../core/services/conexion.service';
import { agruparNavItems, etiquetaRol, navItemsDe } from '../nav-items';

const ETIQUETAS_CONEXION = {
  online: 'En línea',
  sync: 'Sincronizando',
  offline: 'Sin conexión',
} as const;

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
  imports: [RouterLink, RouterLinkActive, ButtonComponent],
  templateUrl: './sidebar-nav.html',
  styleUrl: './sidebar-nav.scss',
  host: { '[class.sidebar-nav--compacto]': 'compacto()' },
})
export class SidebarNavComponent {
  private readonly auth = inject(AuthService);
  private readonly caja = inject(CajaService);
  private readonly conexion = inject(ConexionService);
  private readonly alertaService = inject(AlertaService);
  private readonly router = inject(Router);

  readonly usuario = this.auth.usuarioActual;
  readonly compacto = signal<boolean>(leerCompacto());
  readonly navItems = computed(() => navItemsDe(this.usuario()?.rol));
  readonly gruposNav = computed(() => agruparNavItems(this.navItems()));
  readonly rolEtiqueta = computed(() => etiquetaRol(this.usuario()?.rol));
  readonly esAdmin = computed(() => this.usuario()?.rol === 'ADMINISTRADOR');
  readonly cajaActual = this.caja.cajaActual;
  readonly estadoConexion = this.conexion.estado;
  readonly etiquetaConexion = computed(() => ETIQUETAS_CONEXION[this.estadoConexion()]);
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

  cerrarSesion(): void {
    this.auth.cerrarSesion().subscribe(() => this.router.navigateByUrl('/login'));
  }
}
