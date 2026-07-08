import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface SharedFilters {
    gender?: string | null;
    educationLevel?: string | null;
    // For team_manager: separate male education key
    educationLevelMale?: string | null;
    subEduAdminId?: string | null;
}

@Injectable({ providedIn: 'root' })
export class SharedFiltersService {
    private storageKey = 'sharedFilters';
    private _filters = new BehaviorSubject<SharedFilters>({});
    public filters$ = this._filters.asObservable();

    constructor() {
        try {
            const raw = localStorage.getItem(this.storageKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    this._filters.next(parsed);
                }
            }
        } catch (err) {
            // ignore
        }
    }

    setFilters(partial: SharedFilters) {
        const current = this._filters.getValue() || {};
        // Merge and normalize values
        const merged: SharedFilters = { ...current, ...partial };

        // Normalize empty strings to null
        ['gender', 'educationLevel', 'educationLevelMale', 'subEduAdminId'].forEach((k) => {
            const key = k as keyof SharedFilters;
            if (merged[key] === '') merged[key] = null as any;
        });

        // Ensure education keys follow role+gender semantics when available.
        // If `role` is passed in `partial` or exists in current state, use it to decide
        // which control should hold the education value for `team_manager`.
        // Resolve role: prefer merged/partial, otherwise try auth-user from localStorage
        let role = (merged as any).role || (partial as any).role || '';
        if (!role) {
            try {
                const rawAuth = localStorage.getItem('auth-user');
                if (rawAuth) {
                    const auth = JSON.parse(rawAuth);
                    if (auth?.role) role = auth.role;
                }
            } catch (err) {
                // ignore
            }
        }
        const g = (merged.gender || '')?.toString().toLowerCase();

        if (role === 'team_manager') {
            // For team_manager, female education lives in `educationLevel`, male in `educationLevelMale`.
            if (g === 'boy' || g === 'male') {
                // Move any value in educationLevel -> educationLevelMale if needed
                if (merged.educationLevel && !merged.educationLevelMale) {
                    merged.educationLevelMale = merged.educationLevel;
                    merged.educationLevel = null;
                }
                // Ensure we don't keep stray female key
                merged.educationLevel = null;
            } else if (g === 'girl' || g === 'female') {
                if (merged.educationLevelMale && !merged.educationLevel) {
                    merged.educationLevel = merged.educationLevelMale;
                    merged.educationLevelMale = null;
                }
                merged.educationLevelMale = null;
            } else {
                // No gender info: prefer the most-recent key from `partial`
                if (partial.educationLevelMale !== undefined && partial.educationLevelMale) {
                    merged.educationLevel = null;
                } else if (partial.educationLevel !== undefined && partial.educationLevel) {
                    merged.educationLevelMale = null;
                } else if (merged.educationLevel && merged.educationLevelMale) {
                    // default to clearing male key
                    merged.educationLevelMale = null;
                }
            }
        } else {
            // For all other roles, always use `educationLevel` and clear male key
            if (merged.educationLevelMale && !merged.educationLevel) {
                merged.educationLevel = merged.educationLevelMale;
            }
            merged.educationLevelMale = null;
        }

        this._filters.next(merged);
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(merged));
        } catch (err) {
            // ignore storage errors
        }
        console.log('Updated Filters:', this._filters.getValue());
    }

    getFilters(): SharedFilters {
        return this._filters.getValue();
    }

    clear() {
        this._filters.next({});
        try {
            localStorage.removeItem(this.storageKey);
        } catch (err) {
            // ignore
        }
    }
}
