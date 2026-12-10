import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs/operators';
import { AlertaService } from '../../core/services/alerta.service';
import { AuthService } from '../../core/services/auth.service';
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
  private readonly router = inject(Router);

  private readonly usuario = this.auth.usuarioActual;
  readonly esAdmin = computed(() => {
    const u = this.usuario();
    return u !== null && (u.rolReal ?? u.rol) === 'ADMINISTRADOR';
  });
  readonly modoMostrador = computed(() => this.esAdmin() && this.usuario()?.rol === 'TECNICO');
  readonly vistaAdmin = computed(() => this.usuario()?.rol === 'ADMINISTRADOR');
  private readonly reparto = computed(() => repartirBarraMovil(navItemsDe(this.usuario()?.rol)));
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
    const siguiente = this.modoMostrador() ? 'GESTION' : 'MOSTRADOR';
    this.cerrarMas();
    this.auth.cambiarModo(siguiente).subscribe({
      next: () => void this.router.navigateByUrl(siguiente === 'MOSTRADOR' ? '/punto-venta' : '/alertas'),
      error: () => {},
    });
  }

  cerrarSesion(): void {
    this.cerrarMas();
    this.auth.cerrarSesion().subscribe(() => this.router.navigateByUrl('/login'));
  }
}
