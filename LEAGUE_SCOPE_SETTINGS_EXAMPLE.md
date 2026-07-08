# League Scope Settings Implementation

## Overview
The league scope service has been successfully implemented in the Home component to show/hide filters based on `leagueScopeSettings` data from the profile API.

## Expected Profile API Response Structure

The profile API should return data in the following format:

```json
{
  "status": 200,
  "data": {
    // ... existing user data
    "leagueScopeSettings": {
      "football": {
        "showEduAdmin": true,
        "showSubEduAdmin": true,
        "showOffice": false
      },
      "basketball": {
        "showEduAdmin": true,
        "showSubEduAdmin": false,
        "showOffice": true
      },
      "handball": {
        "showEduAdmin": false,
        "showSubEduAdmin": true,
        "showOffice": true
      },
      "volleyball": {
        "showEduAdmin": true,
        "showSubEduAdmin": true,
        "showOffice": true
      }
    }
  }
}
```

## How It Works

### 1. Filter Visibility Logic
- **Education Admin Filter**: Shown when `showEduAdmin` is `true` (default: `true`)
- **Sub Education Admin Filter**: Shown when `showSubEduAdmin` is `true` (default: `true`)  
- **Office Filter**: Shown when `showOffice` is `true` AND sport type is 'football' (default: `true`)

### 2. Implementation Details
- The service automatically loads `leagueScopeSettings` from the profile API
- Filter visibility is updated when:
  - Component initializes
  - Sport type changes
  - League scope settings are loaded/updated

### 3. HTML Template Changes
The following conditions have been added to the filter elements:

```html
<!-- Education Admin Filter -->
<div *ngIf="!form.controls['eduAdminId'].disabled && showEduAdminFilter">

<!-- Sub Education Admin Filter -->
<div *ngIf="!form.controls['subEduAdminId'].disabled && showSubEduAdminFilter">

<!-- Office Filter -->
<div *ngIf="sportType == 'football' && !form.controls['officeId'].disabled && showOfficeFilter">
```

### 4. Existing Conditions Preserved
All existing filter conditions have been preserved:
- Form control disabled states
- Sport type conditions (office filter only for football)
- All other existing logic remains unchanged

## Usage Examples

### Example 1: Hide Office Filter for Football
```json
{
  "leagueScopeSettings": {
    "football": {
      "showOffice": false
    }
  }
}
```

### Example 2: Hide Education Admin for Handball
```json
{
  "leagueScopeSettings": {
    "handball": {
      "showEduAdmin": false
    }
  }
}
```

### Example 3: Hide Sub Education Admin for Basketball
```json
{
  "leagueScopeSettings": {
    "basketball": {
      "showSubEduAdmin": false
    }
  }
}
```

## Service Methods Available

- `loadLeagueScopeSettingsFromProfile()`: Load settings from profile API
- `getLeagueScopeSettings()`: Get current settings synchronously
- `getLeagueScopeSettingsObservable()`: Get settings as observable
- `updateLeagueScopeSettings(settings)`: Update settings
- `getLeagueScopeSetting(key)`: Get specific setting by key
- `setLeagueScopeSetting(key, value)`: Set specific setting
- `clearLeagueScopeSettings()`: Clear all settings
- `refreshLeagueScopeSettings()`: Refresh from server

## Notes

- If `leagueScopeSettings` is not present in the profile API response, all filters will be shown by default
- The service automatically handles localStorage persistence
- Filter visibility updates are reactive and happen immediately when settings change
- The implementation is backward compatible and doesn't break existing functionality
