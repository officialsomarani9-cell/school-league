# Home Page API Documentation

This document lists all the APIs used on the regular home page (internal/home component), particularly for the blue league overview card and other sections.

## 1. Blue League Overview Card APIs

### Main League Detail API
**Endpoint:** `school/v1/leagueDetail`  
**Method:** `GET`  
**Location:** `leagueDetail()` method (line 808-896)  
**Purpose:** Fetches the main league information displayed in the blue card

**Request Parameters:**
```typescript
{
  sportType: string,                    // Current sport type (e.g., 'football')
  eduAdminId?: string,                 // Education Admin ID (conditional based on league scope)
  subEducationAdminId?: string,        // Sub Education Admin ID (conditional)
  officeId?: string,                   // Office ID (for football only, conditional)
  eduLevelId?: string,                 // Education Level ID
  gender: string,                      // 'boy' or 'girl'
  system?: string                      // System version (if v2)
}
```

**Response Data Used:**
- `_id` - League ID
- `title_en` / `title_ar` - League title
- `city` - City information (en/ar)
- `governorate` - Governorate information (en/ar)
- `status` - League status (Upcoming, Ongoing, Completed)
- `startDate` / `endDate` - League dates
- `startDateTimeMilli` / `endDateTimeMilli` - Timestamps
- `educationLevelMale` / `educationLevelFemale` - Education levels
- `gender` - League gender
- Statistics: regions, participated schools, teams, players

**Triggers Additional Calls:**
- `getLeagueResultTable()` - Gets league groups
- `getScheduleDate()` - Gets calendar dates
- `getTeamMatchesOfLeague()` - Gets ongoing/upcoming matches
- `leagueType()` - Gets league type data

---

### League Type API
**Endpoint:** `school/v1/leagueType`  
**Method:** `GET`  
**Location:** `leagueType()` method (line 898-904)  
**Purpose:** Fetches league type information (General, Regional, Elite)

**Request Parameters:**
```typescript
{
  id: string  // League ID
}
```

**Response:** League type configuration data stored in `leagueTypeData`

---

## 2. League Result Table APIs

### League Groups API
**Endpoint:** `school/v1/leagueGroups`  
**Method:** `GET`  
**Location:** `getLeagueResultTable()` method (line 1618-1628)  
**Purpose:** Fetches all groups in the league

**Request Parameters:**
```typescript
{
  leagueId: string,
  sportType: string
}
```

**Response:** Array of groups, triggers `getResultTable()` for first group

---

### Group Team Match API
**Endpoint:** `admin/v1/groupTeamMatch/{groupId}`  
**Method:** `GET`  
**Location:** `getResultTable()` method (line 1630-1636)  
**Purpose:** Fetches team standings/result table for a specific group

**Request Parameters:**
- Group ID in URL path
- Empty object `{}` as body

**Response:** Team standings with:
- Teams array
- Matches Played (MP)
- Wins (W), Draws (D), Losses (L)
- Goals For (GF), Goals Against (GA)
- Goal Difference (GD)
- Points (PTS)

---

## 3. Calendar & Schedule APIs

### Schedule Dates API
**Endpoint:** `school/v1/scheduleDates`  
**Method:** `GET`  
**Location:** `getScheduleDate()` method (line 1001-1023)  
**Purpose:** Fetches all match dates for the calendar

**Request Parameters:**
```typescript
{
  leagueId: string
}
```

**Response:** Array of date objects with:
- `startDate` - Date string
- `count` - Number of matches on that date
- `status` - 'past', 'upcoming', or 'ongoing'

**Used For:** Calendar events display with color coding

---

### Team Matches of Group API
**Endpoint:** `school/v1/teamMatchesOfGroup`  
**Method:** `GET`  
**Location:** `getgamesList()` method (line 1073-1084)  
**Purpose:** Fetches matches for a specific date (when calendar date is clicked)

**Request Parameters:**
```typescript
{
  matchTime: string,    // Date in format 'YYYY-M-D'
  leagueId: string
}
```

**Response:** Array of matches for that specific date

---

## 4. Ongoing & Upcoming Matches API

### Team Matches of League API
**Endpoint:** `school/v1/teamMatchOfLeagues`  
**Method:** `GET`  
**Location:** `getTeamMatchesOfLeague()` method (line 1025-1043)  
**Purpose:** Fetches ongoing and upcoming matches for the right sidebar

**Request Parameters:**
```typescript
{
  leagueId: string
}
```

**Response:**
```typescript
{
  onGoing: Array<Match>,    // Ongoing matches
  upcoming: Array<Match>    // Upcoming matches
}
```

**Match Object Contains:**
- Team information
- `startTime` - Timestamp
- Location details
- Match status

---

## 5. User Profile & Settings APIs

### Profile API
**Endpoint:** `school/v1/profile`  
**Method:** `GET`  
**Location:** `getProfile()` method (line 467-612)  
**Purpose:** Fetches user profile data

**Request Parameters:** Empty object `{}`

**Response Data Used:**
- User information (name, email, role, gender)
- `sportType` - User's sport types
- `educationLevels` - Available education levels (boys/girls)
- `leagueScopeSettings` - Filter visibility settings
- `operationRquirement` - Popup display settings
- `contractStatus` - Contract information
- `sportTypeField` - Playground details status

**Triggers:**
- `initGender()` - Initializes gender dropdown
- `initializeLeagueScopeSettings()` - Sets up filter visibility
- `updateLeagueTypeButtonVisibility()` - Shows/hides league type buttons

---

### Disable User Role API
**Endpoint:** `common/v1/disableUserRole`  
**Method:** `GET`  
**Location:** Constructor (line 196-210)  
**Purpose:** Fetches role configuration and permissions

**Request Parameters:** Empty object `{}`

**Response Data Used:**
- `isRegEnabled` - Registration enabled status
- `isRegEligibleKeys.isAllowedBothGender` - Gender filter visibility
- `isRegEligibleKeys.isAllowedAllEducationLevel` - Education level filter visibility

---

## 6. Filter Dropdown APIs

### Education Admin API
**Endpoint:** `school/v1/educationAdmin`  
**Method:** `GET`  
**Location:** `getEducationAdmin()` method (line 1295-1342)  
**Purpose:** Fetches education administration list

**Request Parameters:**
- First call: Empty object `{}`
- Subsequent calls: `{ eduAdminId: string, sportType: string }`

**Response:** Array of education admin objects

**Triggers:** `onEducationAdmin()` to get sub-education admins

---

### Sub Education Admin API
**Endpoint:** `school/v1/educationAdmin`  
**Method:** `GET`  
**Location:** `onEducationAdmin()` method (line 1344-1395)  
**Purpose:** Fetches sub-education administration list

**Request Parameters:**
```typescript
{
  eduAdminId: string,
  sportType: string
}
```

**Response:** Array of sub-education admin objects

**Triggers:** `onSubEducationAdmin()` to get offices (for football)

---

### Office API
**Endpoint:** `school/v1/educationAdmin`  
**Method:** `GET`  
**Location:** `onSubEducationAdmin()` method (line 1396-1440)  
**Purpose:** Fetches office list (football only)

**Request Parameters:**
```typescript
{
  subEduAdminId: string
}
```

**Response:** Array of office objects

---

### Dropdown List API
**Endpoint:** `school/v1/lists`  
**Method:** `GET`  
**Location:** `getEducationLevel()` method (line 1476-1571)  
**Purpose:** Fetches education levels based on gender and role

**Request Parameters:**
```typescript
{
  role: string,                    // User role
  gender: string,                  // 'boys' or 'girls'
  sportType: string,               // Current sport type
  isHomeFilter?: boolean           // true for team_manager role
}
```

**Response:**
```typescript
{
  data: {
    educationLevels: {
      boys: {
        primary: Array,
        secondary: Array,
        highSchool: Array
      },
      girls: Array
    }
  }
}
```

---

## 7. Update Current Sport API

### Update API
**Endpoint:** `school/v1/update`  
**Method:** `PUT`  
**Location:** `updatecurrentSport()` method (line 940-952)  
**Purpose:** Updates user's current sport type

**Request Parameters:**
```typescript
{
  currentSportType: string
}
```

**Response:** Success status, triggers profile refresh and page reload

---

## API Call Flow Summary

### Initial Page Load:
1. **Constructor:**
   - `disableUserRole` - Get role permissions

2. **ngOnInit:**
   - No direct API calls (waits for profile)

3. **getProfile()** (called from constructor):
   - `profile` - Get user data
   - Triggers: `initGender()`, `getEducationAdmin()`

4. **initGender()** (from getProfile):
   - Triggers: `getEducationLevel()`, `getEducationAdmin()`

5. **getEducationAdmin()** (from initGender):
   - `getEduAdmin` - Get education admins
   - Triggers: `onEducationAdmin()`

6. **onEducationAdmin()** (from getEducationAdmin):
   - `getEduAdmin` - Get sub-education admins
   - Triggers: `onSubEducationAdmin()` (for football)

7. **onSubEducationAdmin()** (for football only):
   - `getEduAdmin` - Get offices

8. **getEducationLevel()** (from initGender):
   - `dropDownList` - Get education levels

9. **checkFormControlsReady()** (when all controls ready):
   - Triggers: `leagueDetail()`

10. **leagueDetail()** (main API call):
    - `leagueDetail` - Get league data
    - Triggers: `getLeagueResultTable()`, `getScheduleDate()`, `getTeamMatchesOfLeague()`, `leagueType()`

11. **getLeagueResultTable()** (from leagueDetail):
    - `leagueGroups` - Get groups
    - Triggers: `getResultTable()` for first group

12. **getResultTable()** (from getLeagueResultTable):
    - `groupTeamMatch/{groupId}` - Get standings table

13. **getScheduleDate()** (from leagueDetail):
    - `scheduleDates` - Get calendar dates

14. **getTeamMatchesOfLeague()** (from leagueDetail):
    - `teamMatchOfLeagues` - Get ongoing/upcoming matches

15. **leagueType()** (from leagueDetail):
    - `leagueType` - Get league type data

---

## Key Data Structures

### League Data (Blue Card):
```typescript
{
  _id: string,
  title_en: string,
  title_ar: string,
  city: { en: string, ar: string },
  governorate: { en: string, ar: string },
  status: 'Upcoming' | 'Ongoing' | 'Completed',
  startDate: Date,
  endDate: Date,
  startDateTimeMilli: number,
  endDateTimeMilli: number,
  educationLevelMale: string,
  educationLevelFemale: string,
  gender: 'boy' | 'girl',
  // Statistics
  regions: number,
  participatedSchools: number,
  participatedTeams: number,
  participatedPlayers: number
}
```

### Team Standings:
```typescript
{
  teams: Array<{
    _id: string,
    name: string,
    MP: number,  // Matches Played
    W: number,   // Wins
    D: number,   // Draws
    L: number,   // Losses
    GF: number,  // Goals For
    GA: number,  // Goals Against
    GD: number,  // Goal Difference
    PTS: number  // Points
  }>
}
```

### Match Data:
```typescript
{
  _id: string,
  team1: TeamObject,
  team2: TeamObject,
  startTime: number,  // Timestamp
  location: string,
  field: string,
  status: string
}
```

---

## Notes

1. **Conditional API Calls:**
   - `officeId` is only sent for football sport type
   - `subEduLevelId` is only sent for v2 system
   - Filter parameters are conditionally included based on `leagueScopeSettings`

2. **Filter Visibility:**
   - Controlled by `leagueScopeSettings` from profile API
   - Different filters shown/hidden based on sport type and user role

3. **League Type Buttons:**
   - Visibility controlled by `leagueScopeSettings.leagueType`
   - Each button (General, Regional, Elite) can be individually enabled/disabled

4. **Form Control Readiness:**
   - Uses `formControlsReady` object to track when all dropdowns are initialized
   - Only calls `leagueDetail()` when all required controls are ready

5. **Saved Filters:**
   - Filters are persisted using `FiltersService`
   - Saved filters are restored when form controls are initialized

