import {
  Directive,
  Input,
  TemplateRef,
  ViewContainerRef,
  inject,
  effect,
  signal,
} from '@angular/core';
import { AuthService, UserRole } from '../services/auth.service';

@Directive({
  selector: '[appHasRole]',
  standalone: true,
})
export class HasRoleDirective {
  private templateRef = inject(TemplateRef<any>);
  private viewContainer = inject(ViewContainerRef);
  private authService = inject(AuthService);

  private requiredRole = signal<UserRole | null>(null);

  @Input() set appHasRole(role: UserRole | string) {
    this.requiredRole.set(role as UserRole);
  }

  constructor() {
    effect(() => {
      const role = this.requiredRole();
      const currentRole = this.authService.userRole();

      this.viewContainer.clear();

      if (role && currentRole === role) {
        this.viewContainer.createEmbeddedView(this.templateRef);
      }
    });
  }
}
