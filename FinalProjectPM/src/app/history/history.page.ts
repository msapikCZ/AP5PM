import { DatePipe } from '@angular/common';
import { Component, inject, type OnInit } from '@angular/core';
import {
  IonAlert,
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';

import { MatchHistoryService, type MatchSort } from '../services/match-history.service';

@Component({
  selector: 'app-history',
  templateUrl: './history.page.html',
  styleUrls: ['./history.page.scss'],
  imports: [
    DatePipe,
    IonAlert,
    IonButton,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonTitle,
    IonToolbar,
  ],
})
export class HistoryPage implements OnInit {
  readonly history = inject(MatchHistoryService);
  private readonly toastController = inject(ToastController);

  readonly alertButtons = [
    { text: 'Ne', role: 'cancel' },
    {
      text: 'Ano',
      role: 'confirm',
      handler: (): void => {
        void this.clear();
      },
    },
  ];


  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastController.create({ message, duration: 1500, position: 'top' });
    await toast.present();
  }

  async ngOnInit(): Promise<void> {
    await this.history.initialize();
  }

  async remove(id: string): Promise<void> {
    await this.history.remove(id);
    await this.presentToast('Zápas byl odstraněn.');
  }

  async clear(): Promise<void> {
    await this.history.clear();
    await this.presentToast('Historie byla vymazána.');
  }

  changeSort(sort: MatchSort): void {
    this.history.setSort(sort);
  }

  handleSearch(event: Event): void {
    const target = event.target as HTMLIonSearchbarElement;
    this.history.setSearch(target.value ?? '');
  }

}