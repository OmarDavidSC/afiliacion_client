import { NgxSpinnerService } from 'ngx-spinner';
import { Component, OnInit, ViewChild, Inject, Input, OnDestroy, Output, EventEmitter } from '@angular/core';
import { MatDrawer, MatSidenav } from '@angular/material/sidenav';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Eusuario } from '../../models/entidades/Eusuario';
import { AuthStoreService } from '../../stores/auth-store.service';
import { FormularioBase } from '../../pages/FormularioBase';
import { MatDialog } from '@angular/material/dialog';

interface MenuItem {
  label: string;
  icon: string;
  route?: string;
  permission?: string[];
  children?: MenuItem[];
}

@Component({
  selector: 'app-menu-lateral',
  templateUrl: './menu-lateral.component.html',
  styleUrls: ['./menu-lateral.component.css']
})
export class MenuLateralComponent extends FormularioBase implements OnInit {

  public Drawer: MatDrawer | undefined;

  @Output()
  cerrarSesion = new EventEmitter<void>();

  @ViewChild('drawer')
  set MatDrawer(value: MatDrawer) {
    this.Drawer = value;
  }

  UsuarioActual: Eusuario | null = null;
  RolActual: any = null;

  flatMenu: { label: string; icon: string; route: string }[] = [];
  filteredMenu: MenuItem[] = [];

  // MENÚ DEL SISTEMA DE AFILIACIÓN
  menuItems: MenuItem[] = [
    { label: 'Inicio', icon: 'home', route: '/inicio', permission: ['dashboard.view'] },
    {
      label: 'Mi Espacio', icon: 'account_circle',
      children: [
        { label: 'Mi Perfil', icon: 'person', route: '/mi-perfil', permission: ['profile.view'] }
      ]
    },
    {
      label: 'Pacientes', icon: 'groups',
      children: [
        { label: 'Lista de Pacientes', icon: 'badge', route: '/pacientes', permission: ['patients.view', 'patients.manage'] }
      ]
    },
    {
      label: 'Afiliaciones', icon: 'assignment',
      children: [
        { label: 'Gestión de Afiliaciones', icon: 'description', route: '/afiliaciones', permission: ['affiliations.view', 'affiliations.manage'] }
      ]
    },
    {
      label: 'Citas', icon: 'calendar_month',
      children: [
        { label: 'Gestión de Citas', icon: 'event', route: '/citas', permission: ['appointments.view', 'appointments.manage'] }
      ]
    },
    {
      label: 'Administración', icon: 'settings',
      children: [
        { label: 'Usuarios', icon: 'people', route: '/usuarios', permission: ['users.manage'] },
        { label: 'Tipos de Seguro', icon: 'health_and_safety', route: '/tipos-seguro', permission: ['insurance.manage'] }
      ]
    }
  ];

  constructor(
    public dialog: MatDialog,
    public route: ActivatedRoute,
    public router: Router,
    public spinner: NgxSpinnerService,
    public authService: AuthService,
    public auhtStore: AuthStoreService
  ) {
    super('menu-lateral', dialog, route, router, spinner);
  }

  ngOnInit(): void {

    Promise.all([
      this.auhtStore.getUser(),
      this.auhtStore.getRole()
    ]).then(([resultadoUsuario, resultadoRole]) => {
      this.UsuarioActual = resultadoUsuario;
      this.RolActual = resultadoRole;

      this.filtrarMenuPorPermisos();
      this.buildFlatMenu();
    });
  }

  ngOnDestroy(): void { }

  filtrarMenuPorPermisos() {
    this.filteredMenu = this.menuItems
      .map(menu => {
        // si el menú tiene hijos
        if (menu.children) {
          const hijosPermitidos = menu.children.filter(child =>
            this.tienePermiso(
              this.RolActual,
              child.permission || []
            )
          );
          return hijosPermitidos.length > 0
            ? { ...menu, children: hijosPermitidos }
            : null;
        }
        // si es menú simple
        return this.tienePermiso(
          this.RolActual,
          menu.permission || []
        )
          ? menu
          : null;
      })
      .filter(Boolean) as MenuItem[];
  }

  buildFlatMenu() {
    this.flatMenu = [];
    this.filteredMenu.forEach(item => {
      if (item.route) {
        this.flatMenu.push({
          label: item.label,
          icon: item.icon,
          route: item.route
        });
      }
      if (item.children) {
        item.children.forEach(child => {
          this.flatMenu.push({
            label: child.label,
            icon: child.icon,
            route: child.route!
          });
        });
      }
    });
  }

  irAPerfil() {
    this.router.navigate(['/mi-perfil']);
  }

  navigateTo(route: string) {
    this.router.navigate([route]);
    this.Drawer?.toggle();
  }

  OnClickLogout() {
    this.authService.logout();
    this.cerrarSesion.emit();
  }
}
