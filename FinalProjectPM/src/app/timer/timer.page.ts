import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonChip,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, pauseOutline, playOutline, removeOutline } from 'ionicons/icons';

import { MatchService } from '../services/match.service';

@Component({
  selector: 'app-timer',
  templateUrl: './timer.page.html',
  styleUrls: ['./timer.page.scss'],
  imports: [IonButton, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar, IonChip],
})
export class TimerPage {
  private readonly router = inject(Router);
  private readonly alertController = inject(AlertController);
  readonly match = inject(MatchService);

  constructor() {
    addIcons({ addOutline, pauseOutline, playOutline, removeOutline });
  }

  ionViewWillEnter(): void {
    if (!this.match.hasMatch()) {
      void this.router.navigate(['/tabs/home']);
    }
  }

  async endMatch(): Promise<void> {
    await this.match.saveResult();
    await this.router.navigate(['/tabs/history']);
    this.match.end();
  }

  async editTime(): Promise<void> {
    if (this.match.running()) {
      return;
    }
    const totalSeconds = Math.ceil(this.match.remainingMs() / 1000);
    const alert = await this.alertController.create({
      header: 'Upravit čas',
      inputs: [
        { name: 'minutes', type: 'number', placeholder: 'Minuty', min: 0, value: Math.floor(totalSeconds / 60) },
        { name: 'seconds', type: 'number', placeholder: 'Sekundy', min: 0, max: 59, value: totalSeconds % 60 },
      ],
      buttons: [
        { text: 'Zrušit', role: 'cancel' },
        {
          text: 'Uložit',
          role: 'confirm',
          handler: (data: { minutes: string; seconds: string }): void => {
            const minutes = Number(data.minutes);
            const seconds = Number(data.seconds);
            if (Number.isFinite(minutes) && Number.isFinite(seconds)) {
              this.match.setRemainingSeconds(minutes * 60 + seconds);
            }
          },
        },
      ],
    });
    await alert.present();
  }

  async editPenalty(id: string): Promise<void> {
    const penalty = this.match.getPenalty(id);
    if (!penalty) {
      return;
    }
    const totalSeconds = Math.ceil(penalty.remainingMs / 1000);
    const alert = await this.alertController.create({
      header: penalty.team === 'home' ? 'Trest domácích' : 'Trest hostů',
      inputs: [
        { name: 'minutes', type: 'number', placeholder: 'Minuty', min: 0, value: Math.floor(totalSeconds / 60) },
        { name: 'seconds', type: 'number', placeholder: 'Sekundy', min: 0, max: 59, value: totalSeconds % 60 },
      ],
      buttons: [
        { text: 'Zrušit', role: 'cancel' },
        {
          text: 'Smazat',
          role: 'destructive',
          handler: (): void => {
            this.match.removePenalty(id);
          },
        },
        {
          text: 'Uložit',
          role: 'confirm',
          handler: (data: { minutes: string; seconds: string }): void => {
            const minutes = Number(data.minutes);
            const seconds = Number(data.seconds);
            if (Number.isFinite(minutes) && Number.isFinite(seconds)) {
              this.match.setPenaltyRemaining(id, minutes * 60 + seconds);
            }
          },
        },
      ],
    });
    await alert.present();
  }
}
