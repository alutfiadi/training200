sap.ui.define([
], function () {
    "use strict";

    return {

        statusText: function (sStatus) {
            var oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
            switch (sStatus) {
                case "X":
                    return oBundle.getText("statusActive");
                default:
                    return "";
            }
        },

        statusState: function (sStatus) {
            switch (sStatus) {
                case "X":
                    return "Success";
                default:
                    return "None";
            }
        }

    };
});
