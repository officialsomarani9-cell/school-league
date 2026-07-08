import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { GuestUserComponent } from './guest-user/guest-user.component';
import { AuthGuard } from '../_services/auth.guard';
import { RequestScouterComponent } from './request-scouter/request-scouter.component';
import { SportTypeComponent } from './sport-type/sport-type.component';

const routes: Routes = [
  {
    path: '', component: GuestUserComponent,
    children: [
      {
        path: 'guestUser',
        component: GuestUserComponent,
        canActivate: [AuthGuard],
        data: { title: 'GuestUser' }
      }
    ]
  },
  {
    path: '', component: SportTypeComponent,
    children: [
      {
        path: 'sportType',
        component: SportTypeComponent,
        canActivate: [AuthGuard],
        data: { title: 'sportType' }
      }
    ]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class GuestUserRoutingModule { }
