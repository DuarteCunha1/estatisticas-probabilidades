import { Component, OnInit, OnDestroy, signal, inject } from '@angular/core';
import { interval, Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
  standalone: true,
  imports: [CommonModule, RouterLink],
})
export class HeaderComponent implements OnInit, OnDestroy {
  authService = inject(AuthService);
  router = inject(Router);
  currentTime = signal<string>('');
  private timeSubscription?: Subscription;

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/inicio']);
  }

  ngOnInit(): void {
    const dateFormatter = new Intl.DateTimeFormat('pt-PT', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const timeFormatter = new Intl.DateTimeFormat('pt-PT', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const formatTime = () => {
      const now = new Date();
      return `${dateFormatter.format(now)}, ${timeFormatter.format(now)}`;
    };

    this.currentTime.set(formatTime());

    this.timeSubscription = interval(1000).subscribe(() => {
      this.currentTime.set(formatTime());
    });
  }

  ngOnDestroy(): void {
    if (this.timeSubscription) {
      this.timeSubscription.unsubscribe();
    }
  }
}
