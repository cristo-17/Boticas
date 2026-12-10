import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonComponent } from '../../shared/components/button/button';
import { FieldComponent } from '../../shared/components/field/field';
import { ConnStatusComponent } from '../../shared/components/conn-status/conn-status';
import { ErrorTraducido } from '../../core/interceptors/error.interceptor';
import { ModoOperacion, Turno } from '../../core/models/usuario.model';
import { AuthService } from '../../core/services/auth.service';
import { ConexionService } from '../../core/services/conexion.service';
import { environment } from '../../../environments/environment';

const TURNOS: { valor: Turno; horas: string }[] = [
  { valor: 'Mañana', horas: '07:00–14:00' },
  { valor: 'Tarde', horas: '14:00–22:00' },
  { valor: 'Noche', horas: '22:00–07:00' },
];

const ETIQUETAS_CONEXION = {
  online: 'En línea',
  sync: 'Sincronizando',
  offline: 'Sin conexión',
} as const;

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, ButtonComponent, FieldComponent, ConnStatusComponent],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class LoginScreen {
  private readonly auth = inject(AuthService);
  private readonly conexion = inject(ConexionService);
  private readonly router = inject(Router);

  readonly turnos = TURNOS;
  readonly estadoConexion = this.conexion.estado;
  // El hint de contraseñas de demo (login.html) es solo para desarrollo local. isDevMode()
  // (Angular) NO sirve para esto -- verificado con `npm run build`: sigue devolviendo true
  // incluso en la configuración "production" por defecto (docs/BITACORA.md [FE-009]).
  // environment.production sí es confiable: fileReplacements (angular.json) lo intercambia
  // en tiempo de build, el mismo mecanismo ya verificado que cambia apiUrl entre entornos.
  readonly esDesarrollo = !environment.production;

  get etiquetaConexion(): string {
    return ETIQUETAS_CONEXION[this.estadoConexion()];
  }

  readonly form = new FormGroup({
    usuario: new FormControl('', { nonNullable: true, validators: Validators.required }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required }),
    turno: new FormControl<Turno>('Tarde', { nonNullable: true, validators: Validators.required }),
  });

  readonly iniciando = signal(false);
  readonly eligiendoModo = signal(false);
  readonly cambiandoModo = signal(false);
  readonly errorLogin = signal<string | null>(null);
  readonly cuentaBloqueada = signal(false);
  readonly sacudirError = signal(false);
  readonly avisoRecuperacion = signal(false);

  seleccionarTurno(turno: Turno): void {
    this.form.controls.turno.setValue(turno);
  }

  ingresar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.errorLogin.set(null);
    this.cuentaBloqueada.set(false);
    this.sacudirError.set(false);
    this.iniciando.set(true);
    const { usuario, password, turno } = this.form.getRawValue();
    this.auth.iniciarSesion({ usuario, password, turno }).subscribe({
      next: (u) => {
        this.iniciando.set(false);
        if (u.rol === 'ADMINISTRADOR') {
          this.eligiendoModo.set(true);
          return;
        }
        this.router.navigateByUrl('/alertas');
      },
      error: (err: HttpErrorResponse & { traducido?: ErrorTraducido }) => {
        this.iniciando.set(false);
        const codigo = err.traducido?.codigo ?? null;
        this.cuentaBloqueada.set(codigo === 'CUENTA_BLOQUEADA');
        this.errorLogin.set(err.traducido?.mensaje ?? 'Usuario o contraseña incorrectos.');
        setTimeout(() => this.sacudirError.set(true));
      },
    });
  }

  elegirModo(modo: ModoOperacion): void {
    if (this.cambiandoModo()) return;
    if (modo === 'GESTION') {
      this.router.navigateByUrl('/alertas');
      return;
    }
    this.cambiandoModo.set(true);
    this.errorLogin.set(null);
    this.auth.cambiarModo('MOSTRADOR').subscribe({
      next: () => {
        this.cambiandoModo.set(false);
        this.router.navigateByUrl('/punto-venta');
      },
      error: (err: HttpErrorResponse & { traducido?: ErrorTraducido }) => {
        this.cambiandoModo.set(false);
        this.errorLogin.set(err.traducido?.mensaje ?? 'No se pudo cambiar a modo mostrador.');
      },
    });
  }
}
