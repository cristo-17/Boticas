import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs/operators';
import { AlertaService } from '../../core/services/alerta.service';
import { AuthService } from '../../core/services/auth.service';
import { ModoVistaService } from '../../core/services/modo-vista.service';
import { agruparNavItems, etiquetaRol, navItemsDe, repartirBarraMovil } from '../nav-items';

/** Barra inferior móvil: como mucho 5 accesos; el resto, detrás de "Más". */
@Component({
  selector: 'app-bottom-nav',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './bottom-nav.html',
  styleUrl: './bottom-nav.scss',
  host: { '(document:keydown.escape)': 'cerrarMas()' },
})
export class BottomNavComponent {
  private readonly auth = inject(AuthService);
  private readonly alertaService = inject(AlertaService, { optional: true });
  private readonly modoVista = inject(ModoVistaService);
  private readonly router = inject(Router);

  private readonly usuario = this.auth.usuarioActual;
  readonly esAdmin = computed(() => this.usuario()?.rol === 'ADMINISTRADOR');
  readonly modoMostrador = this.modoVista.modoMostrador;
  readonly vistaAdmin = computed(() => this.esAdmin() && !this.modoMostrador());
  private readonly reparto = computed(() => repartirBarraMovil(navItemsDe(this.modoVista.rolVisual())));
  readonly barra = computed(() => this.reparto().barra);
  readonly mas = computed(() => this.reparto().mas);
  readonly gruposMas = computed(() => agruparNavItems(this.mas()));
  readonly rolEtiqueta = computed(() =>
    this.modoMostrador() ? 'Mostrador' : etiquetaRol(this.usuario()?.rol),
  );
  readonly cantidadAlertas = computed(() => this.alertaService?.alertas().length ?? 0);

  readonly masAbierto = signal(false);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** "Más" se marca activo si la pantalla actual es una de las que esconde. */
  readonly masActivo = computed(() => this.mas().some((i) => this.url().startsWith(i.path)));

  alternarMas(): void {
    this.masAbierto.update((v) => !v);
  }

  cerrarMas(): void {
    this.masAbierto.set(false);
  }

  alternarModoMostrador(): void {
    const activando = !this.modoMostrador();
    this.modoVista.alternar();
    this.cerrarMas();
    if (activando) {
      const rutasOperativas = new Set(navItemsDe('TECNICO').map((i) => i.path));
      const actual = this.router.url.split('?')[0];
      if (!rutasOperativas.has(actual)) {
        void this.router.navigateByUrl('/punto-venta');
      }
    }
  }

  cerrarSesion(): void {
    this.cerrarMas();
    this.auth.cerrarSesion().subscribe(() => this.router.navigateByUrl('/login'));
  }
}
