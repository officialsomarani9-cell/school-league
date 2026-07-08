export const EMAIL_REGEX = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
export const START_WITH_ONE = /^1\d*$/;
export const START_WITH_TWO = /^2\d*$/;
export const ONE_OR_TWO = /^[12]\d*/;
export const footballOnlyMode: boolean = false;
// v2 = football only
// v2.1 = all sports (football, handball, volleyball and basketball) -> Dev Branch - phase2_dev
// v2.2 = other sports (handball, volleyball and basketball)
export const version: string = "v2.2";
export const system: string = 'allSports';

export const hideFields: any = {
    office: false
    // *ngIf="api.constants.hideFields['office'] == true"
    // officeId: ['', this.api.constants.hideFields['office'] == true ? Validators.required : ''],
};


