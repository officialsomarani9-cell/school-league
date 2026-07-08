import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { IndividualPlayerComponent } from './individual-player/individual-player.component';
import { IndividualPlayerHomeComponent } from './home/home.component';
import { IndividualPlayerProfileComponent } from './profile/profile.component';
import { IndividualPlayerActivitiesComponent } from './activities/activities.component';
import { IndividualPlayerPlayersComponent } from './players/players.component';
import { IndividualPlayerPlayerDetailComponent } from './players/player-detail/player-detail.component';
import { IndividualGeneralLeagueComponent } from './general-league/general-league.component';
import { IndividualPlayerGameScheduleComponent } from './game-schedule/game-schedule.component';
import { IndividualPlayerMembersComponent } from './members/members.component';
import { IndividualPlayerCoordinatorPlayersComponent } from './coordinator-players/coordinator-players.component';
import { IndividualPlayerGroupDetailComponent } from './game-schedule/group-detail/group-detail.component';
import { AuthGuard } from '../_services/auth.guard';

const routes: Routes = [
  {
    path: '',
    component: IndividualPlayerComponent,
    children: [
      {
        path: 'home',
        component: IndividualPlayerHomeComponent,
        canActivate: [AuthGuard],
        data: { title: 'Home' }
      },
      {
        path: 'profile',
        component: IndividualPlayerProfileComponent,
        canActivate: [AuthGuard],
        data: { title: 'Profile' }
      },
      {
        path: 'activities',
        component: IndividualPlayerActivitiesComponent,
        canActivate: [AuthGuard],
        data: { title: 'Activities' }
      },
      {
        path: 'players',
        component: IndividualPlayerPlayersComponent,
        canActivate: [AuthGuard],
        data: { title: 'Players' }
      },
      {
        path: 'players/player/:playerId',
        component: IndividualPlayerPlayerDetailComponent,
        canActivate: [AuthGuard],
        data: { title: 'Player Detail' }
      },
      {
        path: 'generalLeague/:leagueId',
        component: IndividualGeneralLeagueComponent,
        canActivate: [AuthGuard],
        data: { title: 'General League' }
      },
      {
        path: 'gameSchedule/:leagueId',
        component: IndividualPlayerGameScheduleComponent,
        canActivate: [AuthGuard],
        data: { title: 'Game Schedule' }
      },
      {
        path: 'gameSchedule/:leagueId/:winners',
        component: IndividualPlayerGameScheduleComponent,
        canActivate: [AuthGuard],
        data: { title: 'Game Winners' }
      },
      {
        path: 'groupDetail/:leagueId/:groupId',
        component: IndividualPlayerGroupDetailComponent,
        canActivate: [AuthGuard],
        data: { title: 'Group Detail' }
      },
      {
        path: 'groupDetail/:leagueId/:groupId/:winners',
        component: IndividualPlayerGroupDetailComponent,
        canActivate: [AuthGuard],
        data: { title: 'Group Winners' }
      },
      {
        path: 'members',
        component: IndividualPlayerMembersComponent,
        canActivate: [AuthGuard],
        data: { title: 'Members' }
      },
      {
        path: 'coordinator-players',
        component: IndividualPlayerCoordinatorPlayersComponent,
        canActivate: [AuthGuard],
        data: { title: 'Coordinator Players' }
      },
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full'
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class IndividualPlayerRoutingModule { }

