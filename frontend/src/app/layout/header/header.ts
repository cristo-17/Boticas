import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { ButtonComponent } from '../../shared/components/button/button';
import { HeaderNotificacionesComponent } from './header-notificaciones';
import { HeaderColaComponent } from './header-cola';
import { AuthService } from '../../core/services/auth.service';
import { CajaService } from '../../core/services/caja.service';
import { textoSede } from '../../core/utils/sede.util';
import { tituloRuta } from '../nav-items';

@Component({
  selector: 'app-header',
  imports: [ButtonComponent, HeaderColaComponent, HeaderNotificacionesComponent],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class HeaderComponent {
  private readonly auth = inject(AuthService);
  private readonly cajaService = inject(CajaService, { optional: true });
  private readonly router = inject(Router);

  readonly usuario = this.auth.usuarioActual;
  readonly cajaAbierta = computed(() => this.cajaService?.cajaActual()?.abierta ?? false);

  private readonly url = toSignal(
    this.router.events instanceof Observable
      ? this.router.events.pipe(
          filter((e): e is NavigationEnd => e instanceof NavigationEnd),
          map((e) => e.urlAfterRedirects),
        )
      : of(this.router.url ?? ''),
    { initialValue: this.router.url ?? '' },
  );

  readonly tituloActual = computed(() => tituloRuta(this.url()));

  // boticaNombre/boticaDireccion vienen crudos del backend (Tarea 12); sin dirección queda solo el nombre (textoSede).
  readonly sede = computed(() => {
    const u = this.usuario();
    return u ? textoSede(u.boticaNombre, u.boticaDireccion) : 'Sin sesión iniciada';
  });

  cerrarSesion(): void {
    this.auth.cerrarSesion().subscribe(() => this.router.navigateByUrl('/login'));
  }
}
