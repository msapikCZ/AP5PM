import { Component, EnvironmentInjector, inject } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { stopwatchOutline, homeOutline, timeOutline } from 'ionicons/icons';

import { MatchService } from '../services/match.service';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
})
export class TabsPage {
  public environmentInjector = inject(EnvironmentInjector);
  readonly match = inject(MatchService);

  constructor() {
    addIcons({
      stopwatchOutline,
      homeOutline,
      timeOutline,
    });
  }
}
