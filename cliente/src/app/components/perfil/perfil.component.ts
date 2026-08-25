import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { UtilizadorService } from '../../services/utilizador.service';

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.component.html',
  styleUrls: ['./perfil.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule],
})
export class PerfilComponent implements OnInit {
  nomeInput = signal<string>('');
  emailDisplay = signal<string>('');
  roleDisplay = signal<string>('');

  // Estados para alteração de nome
  isSavingNome = signal<boolean>(false);
  sucessoNome = signal<string>('');
  erroNome = signal<string>('');

  // Estados para alteração de palavra-passe
  passAtual = signal<string>('');
  novaPass = signal<string>('');
  confimaPass = signal<string>('');
  isSavingPassword = signal<boolean>(false);
  sucessoPassword = signal<string>('');
  erroPassword = signal<string>('');

  // Estados para modal de eliminação de conta
  showModalEliminar = signal<boolean>(false);
  passwordConfirmEliminar = signal<string>('');
  isDeleting = signal<boolean>(false);
  erroModalEliminar = signal<string>('');

  constructor(
    public authService: AuthService,
    private utilizadorService: UtilizadorService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.nomeInput.set(this.authService.userName());
    this.roleDisplay.set(this.authService.userRole());
  }

  // 1. Alterar Nome de Utilizador
  async onGuardarNome(): Promise<void> {
    const nomeLimpo = this.nomeInput().trim();
    if (!nomeLimpo || nomeLimpo.length < 3) {
      this.erroNome.set('Por favor, introduza um nome válido (mínimo 3 caracteres).');
      this.sucessoNome.set('');
      return;
    }

    const userId = this.authService.userId();
    if (!userId) {
      this.erroNome.set('Sessão inválida. Por favor, volte a entrar.');
      return;
    }

    this.isSavingNome.set(true);
    this.erroNome.set('');
    this.sucessoNome.set('');

    try {
      await this.utilizadorService.updateUtilizador(userId, { nome: nomeLimpo });
      this.authService.updateName(nomeLimpo);
      this.sucessoNome.set('Perfil atualizado com sucesso!');
    } catch (err: any) {
      this.erroNome.set(err.message || 'Erro ao atualizar nome de utilizador.');
    } finally {
      this.isSavingNome.set(false);
    }
  }

  // 2. Alterar Palavra-passe
  async onAlterarPassword(): Promise<void> {
    this.erroPassword.set('');
    this.sucessoPassword.set('');

    if (!this.passAtual()) {
      this.erroPassword.set('Por favor, introduza a sua palavra-passe atual.');
      return;
    }

    if (!this.novaPass() || this.novaPass().length < 8) {
      this.erroPassword.set('A nova palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }

    // Validar letras e números
    const temLetra = /[a-zA-Z]/.test(this.novaPass());
    const temNumero = /[0-9]/.test(this.novaPass());
    if (!temLetra || !temNumero) {
      this.erroPassword.set('A nova palavra-passe deve conter pelo menos uma letra e um número.');
      return;
    }

    if (this.novaPass() !== this.confimaPass()) {
      this.erroPassword.set('A nova palavra-passe e a confirmação não coincidem.');
      return;
    }

    const userId = this.authService.userId();
    if (!userId) {
      this.erroPassword.set('Sessão inválida. Por favor, volte a entrar.');
      return;
    }

    this.isSavingPassword.set(true);

    try {
      await this.utilizadorService.updateUtilizador(userId, {
        currentPassword: this.passAtual(),
        password: this.novaPass(),
      });
      this.sucessoPassword.set('Palavra-passe alterada com sucesso!');
      this.passAtual.set('');
      this.novaPass.set('');
      this.confimaPass.set('');
    } catch (err: any) {
      this.erroPassword.set(err.message || 'Erro ao alterar palavra-passe.');
    } finally {
      this.isSavingPassword.set(false);
    }
  }

  // 3. Eliminar Conta
  abrirModalEliminar(): void {
    this.passwordConfirmEliminar.set('');
    this.erroModalEliminar.set('');
    this.showModalEliminar.set(true);
  }

  fecharModalEliminar(): void {
    this.showModalEliminar.set(false);
    this.passwordConfirmEliminar.set('');
    this.erroModalEliminar.set('');
  }

  async onConfirmarEliminarConta(): Promise<void> {
    if (!this.passwordConfirmEliminar()) {
      this.erroModalEliminar.set('Introduza a sua palavra-passe atual para confirmar.');
      return;
    }

    const userId = this.authService.userId();
    if (!userId) {
      this.erroModalEliminar.set('Sessão inválida.');
      return;
    }

    this.isDeleting.set(true);
    this.erroModalEliminar.set('');

    try {
      await this.utilizadorService.deleteUtilizador(userId, this.passwordConfirmEliminar());
      this.fecharModalEliminar();
      this.authService.logout();
      this.router.navigate(['/inicio']);
    } catch (err: any) {
      this.erroModalEliminar.set(err.message || 'Erro ao eliminar conta.');
    } finally {
      this.isDeleting.set(false);
    }
  }
}
