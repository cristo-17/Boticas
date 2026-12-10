import { Rol } from '../core/models/usuario.model';

export type NavGroup = 'operacion' | 'inventario' | 'control';

export interface NavItem {
  path: string;
  label: string;
  shortLabel: string;
  icon: string;
  grupo?: NavGroup;
  /** R17: si está, solo esos roles ven el item. Sin roles = todos. */
  roles?: Rol[];
}

export interface GrupoNav {
  id: NavGroup;
  titulo: string;
  items: NavItem[];
}

const TITULOS_GRUPO: Record<NavGroup, string> = {
  operacion: 'Operación',
  inventario: 'Inventario',
  control: 'Control',
};

/** Etiqueta legible del rol activo para mostrar en cabecera, sidebar y menú móvil. */
export function etiquetaRol(rol: Rol | undefined): string {
  if (rol === 'ADMINISTRADOR') return 'Administrador';
  if (rol === 'TECNICO') return 'Técnico';
  return 'Sin rol';
}

/** Items de navegación del sidebar (escritorio) y barra inferior (móvil). */
export const NAV_ITEMS: NavItem[] = [
  { path: '/alertas', label: 'Dashboard', shortLabel: 'Dashboard', icon: 'bi-speedometer2', grupo: 'operacion' },
  { path: '/punto-venta', label: 'Punto de venta', shortLabel: 'Vender', icon: 'bi-cart3', grupo: 'operacion', roles: ['TECNICO'] },
  { path: '/caja', label: 'Caja', shortLabel: 'Caja', icon: 'bi-cash-stack', grupo: 'operacion' },
  { path: '/ventas', label: 'Historial ventas', shortLabel: 'Ventas', icon: 'bi-receipt', grupo: 'operacion' },
  { path: '/inventario', label: 'Inventario / Lotes', shortLabel: 'Stock', icon: 'bi-box-seam', grupo: 'inventario' },
  { path: '/merma', label: 'Registrar merma', shortLabel: 'Merma', icon: 'bi-trash3', grupo: 'inventario' },
  { path: '/catalogo', label: 'Catálogo', shortLabel: 'Catálogo', icon: 'bi-journal-medical', grupo: 'inventario', roles: ['ADMINISTRADOR'] },
  { path: '/kardex', label: 'Kardex', shortLabel: 'Kardex', icon: 'bi-list-columns-reverse', grupo: 'inventario', roles: ['ADMINISTRADOR'] },
  { path: '/reportes', label: 'Resultados', shortLabel: 'Resultados', icon: 'bi-bar-chart-line', grupo: 'control', roles: ['ADMINISTRADOR'] },
  // Tarea 22: ventas sin conexión con problemas al llegar (D-E2-7).
  { path: '/revisiones', label: 'Ventas por revisar', shortLabel: 'Revisar', icon: 'bi-clipboard-check', grupo: 'control', roles: ['ADMINISTRADOR'] },
  { path: '/usuarios', label: 'Usuarios', shortLabel: 'Usuarios', icon: 'bi-people', grupo: 'control', roles: ['ADMINISTRADOR'] },
];

/** Items que ve ese rol (sin sesión, solo los de todos). */
export function navItemsDe(rol: Rol | undefined): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || (rol !== undefined && item.roles.includes(rol)));
}

/** Título de la sección actual para mostrar en la topbar de escritorio. */
export function tituloRuta(url: string): string {
  const limpio = url.split('?')[0].split('#')[0];
  return NAV_ITEMS.find((i) => limpio === i.path || limpio.startsWith(i.path + '/'))?.label ?? 'BoticaSys';
}

/** Agrupa los items por sección preservando el orden del menú y omitiendo grupos vacíos. */
export function agruparNavItems(items: NavItem[]): GrupoNav[] {
  const orden: NavGroup[] = ['operacion', 'inventario', 'control'];
  return orden
    .map((id) => ({
      id,
      titulo: TITULOS_GRUPO[id],
      items: items.filter((item) => (item.grupo ?? 'operacion') === id),
    }))
    .filter((grupo) => grupo.items.length > 0);
}

/** Barra inferior del celular: como mucho 5 accesos (Tarea 17). Con más items, 4 + "Más". */
export const MAX_ACCESOS_BARRA = 5;

/**
 * Los que quedan en la barra cuando no caben todos: lo de cada turno (vender,
 * caja) y lo de un vistazo (dashboard, stock). Lo demás va en "Más", también
 * lo que se agregue después (usuarios, reportes, Kardex).
 */
const PRIORIDAD_BARRA = ['/punto-venta', '/caja', '/alertas', '/inventario', '/reportes'];

export interface RepartoBarra {
  barra: NavItem[];
  mas: NavItem[];
}

export function repartirBarraMovil(items: NavItem[]): RepartoBarra {
  if (items.length <= MAX_ACCESOS_BARRA) {
    return { barra: items, mas: [] };
  }
  const prioridad = (item: NavItem) => {
    const i = PRIORIDAD_BARRA.indexOf(item.path);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  const elegidos = new Set([...items].sort((a, b) => prioridad(a) - prioridad(b)).slice(0, MAX_ACCESOS_BARRA - 1));
  // En la barra conservan el orden del menú de escritorio; "Más" también.
  return { barra: items.filter((i) => elegidos.has(i)), mas: items.filter((i) => !elegidos.has(i)) };
}
