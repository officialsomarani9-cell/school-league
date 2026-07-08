import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { AuthGuard } from "../_services/auth.guard";
import { InternalComponent } from './internal/internal.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { MyProfileComponent } from './my-profile/my-profile.component';
import { EditProfileComponent } from './my-profile/edit-profile/edit-profile.component';
import { MyActivitesComponent } from './my-activites/my-activites.component';
import { MyTeamsComponent } from './my-teams/my-teams.component';
import { PlayersComponent } from './my-teams/players/players.component';
import { GeneralLeagueComponent } from './leagues/general-league/general-league.component';
import { GameScheduleComponent } from './leagues/general-league/game-schedule/game-schedule.component';
import { GroupDetailComponent } from './leagues/general-league/game-schedule/group-detail/group-detail.component';
import { MembersComponent } from './members/members.component';
import { CustomizeMyTeamComponent } from './my-teams/customize-my-team/customize-my-team.component';
import { KnockoutStageComponent } from './leagues/general-league/game-schedule/knockout-stage/knockout-stage.component';
import { PartcipantedGamesListingComponent } from './leagues/general-league/partcipanted-games-listing/partcipanted-games-listing.component';
import { RoundMatchWinnerTeamInfoComponent } from './leagues/general-league/round-match-winner-team-info/round-match-winner-team-info.component';
import { ReplacePlayersComponent } from './my-teams/replace-players/replace-players.component';
import { DeleteMyAccountComponent } from './delete-my-account/delete-my-account.component';
import { PlaygroundDetailsComponent } from './playground-details/playground-details.component';

const routes: Routes = [
  {
    path: '', component: InternalComponent,
    children: [
      {
        path: '',
        redirectTo: 'home',
        pathMatch: 'full'
      },
      {
        path: 'home', component: HomeComponent, canActivate: [AuthGuard],
        data: { title: 'Home' }
      },
      {
        path: 'dashboard',
        component: DashboardComponent,
        canActivate: [AuthGuard],
        data: { title: 'Dashboard' }
      },
      {
        path: 'profile',
        component: MyProfileComponent,
        canActivate: [AuthGuard],
        data: { title: 'My Profile' }
      },
      {
        path: 'editProfile/:playerId',
        component: EditProfileComponent,
        canActivate: [AuthGuard],
        data: { title: 'Edit Profile' }
      },

      {
        path: 'myActivites',
        component: MyActivitesComponent,
        canActivate: [AuthGuard],
        data: { title: 'My Activites' }
      },
      {
        path: 'playgroundDetails',
        component: PlaygroundDetailsComponent,
        canActivate: [AuthGuard],
        data: { title: 'Playground Details' }
      },
      {
        path: 'myTeams',
        component: MyTeamsComponent,
        canActivate: [AuthGuard],
        data: { title: 'Teams and Players' }
      },
      {
        path: 'members',
        component: MembersComponent,
        canActivate: [AuthGuard],
        data: { title: 'Members' }
      },
      {
        path: 'participantedgames/:id',
        component: PartcipantedGamesListingComponent,
        canActivate: [AuthGuard],
        data: { title: 'participanted games' }
      },
      {
        path: 'teamPlayers/:totalTeams/:teamId/:eligibleInLeague/:isFinalApprovedForLeague',
        component: PlayersComponent,
        canActivate: [AuthGuard],
        data: { title: 'Team Players' }
      },
      {
        path: 'generalLeague/:leagueId',
        component: GeneralLeagueComponent,
        canActivate: [AuthGuard],
        data: { title: 'General League Detail' }
      },
      {
        path: 'regionalLeague/:leagueId',
        component: GeneralLeagueComponent,
        canActivate: [AuthGuard],
        data: { title: 'Regional League Detail' }
      }, {
        path: 'eliteLeague/:leagueId',
        component: GeneralLeagueComponent,
        canActivate: [AuthGuard],
        data: { title: 'Elite League Detail' }
      },
      {
        path: 'gameSchedule/:leagueId',
        component: GameScheduleComponent,
        canActivate: [AuthGuard],
        data: { title: 'Game Schedule' }
      },
      {
        path: 'knockoutStage/general/:leagueId',
        component: KnockoutStageComponent,
        canActivate: [AuthGuard],
        data: { title: 'Knockout Stage' }
      },
      {
        path: 'gameSchedule/:leagueId/:winners',
        component: GameScheduleComponent,
        canActivate: [AuthGuard],
        data: { title: 'Game Winners' }
      },
      {
        path: 'groupDetail/:leagueId/:groupId',
        component: GroupDetailComponent,
        canActivate: [AuthGuard],
        data: { title: 'Group Detail' }
      },
      {
        path: 'groupDetail/:leagueId/:groupId/:winners',
        component: GroupDetailComponent,
        canActivate: [AuthGuard],
        data: { title: 'Groups Winners' }
      },
      {
        path: 'customizeMyTeam/:teamID/:leagueId',
        component: CustomizeMyTeamComponent,
        canActivate: [AuthGuard],
        data: { title: 'Groups Winners' }
      },
      {
        path: 'replacePlayers/:teamID/:leagueId',
        component: ReplacePlayersComponent,
        canActivate: [AuthGuard],
        data: { title: 'Replace players' }
      },
      {
        path: 'deleteMyAccount',
        component: DeleteMyAccountComponent,
        canActivate: [AuthGuard],
        data: { title: 'Delete my account' }
      },
      {
        path: 'roundMatchWinnerTeam/:teamId',
        component: RoundMatchWinnerTeamInfoComponent,
        canActivate: [AuthGuard],
        data: { title: 'Round Match Winner Team Info' }
      },
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class InternalRoutingModule { }
