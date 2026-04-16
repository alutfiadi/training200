sap.ui.define([
    "com/accenture/training200/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "sap/ui/core/Fragment",
    "sap/ui/core/BusyIndicator",
    "sap/m/MessagePopover",
    "sap/m/MessageItem",
    "com/accenture/training200/formatter/formatter"
], function (BaseController, JSONModel, Filter, FilterOperator, MessageBox, Fragment, BusyIndicator, MessagePopover, MessageItem, formatter) {
    "use strict";

    return BaseController.extend("com.accenture.training200.controller.Detail", {

        formatter: formatter,

        onInit: function () {
            var oViewModel = new JSONModel({
                editMode: false,
                createMode: false,
                busy: false,
                delay: 0,
                pageTitle: "",
                pageSubtitle: "",
                statusChecked: false,
                messageCount: 0,
                messages: []
            });
            this.getView().setModel(oViewModel, "view");

            this.getRouter().getRoute("RouteDetail").attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {
            var sEmployeeId = oEvent.getParameter("arguments").employeeId;
            var oViewModel = this.getView().getModel("view");

            if (sEmployeeId === "new") {
                oViewModel.setProperty("/createMode", true);
                oViewModel.setProperty("/editMode", false);
                oViewModel.setProperty("/pageTitle", this.getResourceBundle().getText("newEmployee"));
                oViewModel.setProperty("/pageSubtitle", "");
                this.getView().unbindElement();
                this._clearForm();
            } else {
                oViewModel.setProperty("/createMode", false);
                oViewModel.setProperty("/editMode", false);
                this._sEmployeeId = sEmployeeId;
                this._bindEmployee(sEmployeeId);
            }
        },

        _bindEmployee: function (sEmployeeId) {
            var that = this;
            var oModel = this.getView().getModel();
            var sPath = "/Employee('" + sEmployeeId + "')";

            BusyIndicator.show(0);

            new Promise(function (resolve, reject) {
                oModel.read(sPath, {
                    success: function (oData) { resolve(oData); },
                    error: function (oError) { reject(oError); }
                });
            }).then(function (oData) {
                that.getView().bindElement({ path: sPath });
                var oVM = that.getView().getModel("view");
                oVM.setProperty("/pageTitle", oData.EmployeeName);
                oVM.setProperty("/pageSubtitle", oData.EmployeeId);
                oVM.setProperty("/statusChecked", oData.Status === "X");
                BusyIndicator.hide();
            }).catch(function (oError) {
                BusyIndicator.hide();
                MessageBox.error(that._getBackendErrorMessage(oError));
            });
        },

        _clearForm: function () {
            this.byId("inpEmployeeName").setValue("");
            this.byId("dpBirthDate").setValue("");
            this.byId("inpEmail").setValue("");
            this.byId("inpPhoneNo").setValue("");
            this.byId("inpDepartmentId").setValue("");
            this.byId("dpHireDate").setValue("");
            this.byId("inpSalary").setValue("");
            this.byId("inpCurrencyCode").setValue("");
            this.getView().getModel("view").setProperty("/statusChecked", false);
            this._clearValidationStates();
        },

        onNavBack: function () {
            this.getRouter().navTo("RouteHome");
        },

        onEdit: function () {
            this.getView().getModel("view").setProperty("/editMode", true);
        },

        onSave: function () {
            if (!this._validateForm()) {
                return;
            }
            var that = this;
            var oModel = this.getView().getModel();
            var oViewModel = this.getView().getModel("view");
            var bCreateMode = oViewModel.getProperty("/createMode");
            var oBundle = this.getResourceBundle();

            var oPayload = {
                EmployeeName: this.byId("inpEmployeeName").getValue(),
                BirthDate: this._parseDate(this.byId("dpBirthDate").getDateValue()),
                Email: this.byId("inpEmail").getValue(),
                PhoneNo: this.byId("inpPhoneNo").getValue(),
                DepartmentId: this.byId("inpDepartmentId").getValue(),
                HireDate: this._parseDate(this.byId("dpHireDate").getDateValue()),
                Salary: this.byId("inpSalary").getValue().replace(/,/g, ""),
                CurrencyCode: this.byId("inpCurrencyCode").getValue()
            };

            BusyIndicator.show(0);

            if (bCreateMode) {
                new Promise(function (resolve, reject) {
                    oModel.create("/Employee", oPayload, {
                        success: function (oData) { resolve(oData); },
                        error: function (oError) { reject(oError); }
                    });
                }).then(function () {
                    BusyIndicator.hide();
                    MessageBox.success(oBundle.getText("createSuccess"), {
                        onClose: function () {
                            that.getRouter().navTo("RouteHome");
                        }
                    });
                }).catch(function (oError) {
                    BusyIndicator.hide();
                    MessageBox.error(that._getBackendErrorMessage(oError));
                });
            } else {
                var sPath = "/Employee('" + this._sEmployeeId + "')";
                new Promise(function (resolve, reject) {
                    oModel.update(sPath, oPayload, {
                        success: function () { resolve(); },
                        error: function (oError) { reject(oError); }
                    });
                }).then(function () {
                    BusyIndicator.hide();
                    MessageBox.success(oBundle.getText("updateSuccess"), {
                        onClose: function () {
                            that.getRouter().navTo("RouteHome");
                        }
                    });
                }).catch(function (oError) {
                    BusyIndicator.hide();
                    MessageBox.error(that._getBackendErrorMessage(oError));
                });
            }
        },

        _parseDate: function (oDate) {
            if (!oDate) {
                return null;
            }
            // Return date adjusted to UTC to avoid timezone offset issues
            return new Date(Date.UTC(oDate.getFullYear(), oDate.getMonth(), oDate.getDate()));
        },

        onCancel: function () {
            var oViewModel = this.getView().getModel("view");
            var bCreateMode = oViewModel.getProperty("/createMode");
            this._clearValidationStates();

            if (bCreateMode) {
                this.getRouter().navTo("RouteHome");
            } else {
                oViewModel.setProperty("/editMode", false);
                this._bindEmployee(this._sEmployeeId);
            }
        },

        // Department Value Help
        onDepartmentVH: function () {
            var that = this;

            if (!this._pDepartmentVHDialog) {
                this._pDepartmentVHDialog = Fragment.load({
                    id: this.getView().getId(),
                    name: "com.accenture.training200.fragment.DepartmentVH",
                    controller: this
                }).then(function (oDialog) {
                    that.getView().addDependent(oDialog);
                    return oDialog;
                });
            }

            this._pDepartmentVHDialog.then(function (oDialog) {
                oDialog.open();
            });
        },

        onDepartmentVHSearch: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oFilter = new Filter({
                filters: [
                    new Filter("DepartmentId", FilterOperator.Contains, sValue),
                    new Filter("DepartmentName", FilterOperator.Contains, sValue)
                ],
                and: false
            });
            oEvent.getSource().getBinding("items").filter([oFilter]);
        },

        onDepartmentVHConfirm: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("selectedItem");
            if (oSelectedItem) {
                var oContext = oSelectedItem.getBindingContext();
                this.byId("inpDepartmentId").setValue(oContext.getProperty("DepartmentId"));
                // Set DepartmentName text if in create mode
                var oTxtDeptName = this.byId("txtDepartmentName");
                if (oTxtDeptName) {
                    oTxtDeptName.setText(oContext.getProperty("DepartmentName"));
                }
            }
        },

        onDepartmentVHCancel: function () {
            // Dialog closes automatically
        },

        // Currency Value Help
        onCurrencyVH: function () {
            var that = this;

            if (!this._pCurrencyVHDialog) {
                this._pCurrencyVHDialog = Fragment.load({
                    id: this.getView().getId(),
                    name: "com.accenture.training200.fragment.CurrencyVH",
                    controller: this
                }).then(function (oDialog) {
                    that.getView().addDependent(oDialog);
                    return oDialog;
                });
            }

            this._pCurrencyVHDialog.then(function (oDialog) {
                oDialog.open();
            });
        },

        onCurrencyVHSearch: function (oEvent) {
            var sValue = oEvent.getParameter("value");
            var oFilter = new Filter({
                filters: [
                    new Filter("currency", FilterOperator.Contains, sValue),
                    new Filter("longText", FilterOperator.Contains, sValue)
                ],
                and: false
            });
            oEvent.getSource().getBinding("items").filter([oFilter]);
        },

        onCurrencyVHConfirm: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("selectedItem");
            if (oSelectedItem) {
                var oContext = oSelectedItem.getBindingContext();
                this.byId("inpCurrencyCode").setValue(oContext.getProperty("currency"));
            }
        },

        onCurrencyVHCancel: function () {
            // Dialog closes automatically
        },

        // ── Per-field onChange handlers ──────────────────────────────────────────

        onEmployeeNameChange: function (oEvent) {
            var oField = oEvent.getSource();
            if (!oField.getValue().trim()) {
                oField.setValueState("Error");
                oField.setValueStateText("Employee Name is required");
                this._updateMessageForField("employeeName", "Employee Name is required");
            } else {
                oField.setValueState("Success");
                oField.setValueStateText("");
                this._removeMessageForField("employeeName");
            }
        },

        onPhoneNoChange: function (oEvent) {
            var oField = oEvent.getSource();
            var sPhone = oField.getValue().trim();
            if (!sPhone) {
                oField.setValueState("Error");
                oField.setValueStateText("Phone Number is required");
                this._updateMessageForField("phoneNo", "Phone Number is required");
            } else if (!/^\+?[\d\s\-\(\)]{7,20}$/.test(sPhone)) {
                oField.setValueState("Error");
                oField.setValueStateText("Invalid format (e.g. +62 812-3456-7890)");
                this._updateMessageForField("phoneNo", "Phone Number: invalid format");
            } else {
                oField.setValueState("Success");
                oField.setValueStateText("");
                this._removeMessageForField("phoneNo");
            }
        },

        onEmailChange: function (oEvent) {
            var oField = oEvent.getSource();
            var sEmail = oField.getValue().trim();
            if (sEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sEmail)) {
                oField.setValueState("Error");
                oField.setValueStateText("Invalid email address format");
                this._updateMessageForField("email", "Email: invalid format");
            } else {
                oField.setValueState("None");
                oField.setValueStateText("");
                this._removeMessageForField("email");
            }
        },

        onBirthDateChange: function (oEvent) {
            var oDp = oEvent.getSource();
            var oBirth = oDp.getDateValue();
            if (oBirth) {
                var oToday = new Date();
                var nAge = oToday.getFullYear() - oBirth.getFullYear();
                var nM = oToday.getMonth() - oBirth.getMonth();
                if (nM < 0 || (nM === 0 && oToday.getDate() < oBirth.getDate())) { nAge--; }
                if (nAge < 18) {
                    oDp.setValueState("Error");
                    oDp.setValueStateText("Employee must be at least 18 years old");
                    this._updateMessageForField("birthDate", "Birth Date: must be at least 18 years old");
                } else {
                    oDp.setValueState("Success");
                    oDp.setValueStateText("");
                    this._removeMessageForField("birthDate");
                }
            } else {
                oDp.setValueState("None");
                this._removeMessageForField("birthDate");
            }
        },

        onSalaryChange: function (oEvent) {
            var oField = oEvent.getSource();
            var sRaw = oField.getValue().replace(/,/g, "").trim();
            if (!sRaw) { return; }
            var nValue = parseFloat(sRaw);
            if (isNaN(nValue)) {
                oField.setValueState("Error");
                oField.setValueStateText("Please enter a valid number");
                return;
            }
            var sFormatted = nValue.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2
            });
            oField.setValue(sFormatted);
            oField.setValueState("None");
        },

        // ── Validation helpers ───────────────────────────────────────────────────

        // Add or replace a single field's message (keyed by sFieldKey)
        _updateMessageForField: function (sFieldKey, sText) {
            var oVM = this.getView().getModel("view");
            var aMessages = oVM.getProperty("/messages").filter(function (m) {
                return m.key !== sFieldKey;
            });
            aMessages.push({ key: sFieldKey, text: sText });
            oVM.setProperty("/messages", aMessages);
            oVM.setProperty("/messageCount", aMessages.length);
        },

        // Remove a field's message once it becomes valid
        _removeMessageForField: function (sFieldKey) {
            var oVM = this.getView().getModel("view");
            var aMessages = oVM.getProperty("/messages").filter(function (m) {
                return m.key !== sFieldKey;
            });
            oVM.setProperty("/messages", aMessages);
            oVM.setProperty("/messageCount", aMessages.length);
        },

        _clearValidationStates: function () {
            var oVM = this.getView().getModel("view");
            oVM.setProperty("/messages", []);
            oVM.setProperty("/messageCount", 0);
            ["inpEmployeeName", "inpEmail", "inpPhoneNo"].forEach(function (sId) {
                var oCtrl = this.byId(sId);
                if (oCtrl) {
                    oCtrl.setValueState("None");
                    oCtrl.setValueStateText("");
                }
            }, this);
            var oDp = this.byId("dpBirthDate");
            if (oDp) {
                oDp.setValueState("None");
                oDp.setValueStateText("");
            }
        },

        _validateForm: function () {
            this._clearValidationStates();
            var bValid = true;
            var aMessages = [];

            // Employee Name — mandatory
            var oName = this.byId("inpEmployeeName");
            if (!oName.getValue().trim()) {
                oName.setValueState("Error");
                oName.setValueStateText("Employee Name is required");
                aMessages.push({ key: "employeeName", text: "Employee Name is required" });
                bValid = false;
            }

            // Phone Number — mandatory + basic format
            var oPhone = this.byId("inpPhoneNo");
            var sPhone = oPhone.getValue().trim();
            if (!sPhone) {
                oPhone.setValueState("Error");
                oPhone.setValueStateText("Phone Number is required");
                aMessages.push({ key: "phoneNo", text: "Phone Number is required" });
                bValid = false;
            } else if (!/^\+?[\d\s\-\(\)]{7,20}$/.test(sPhone)) {
                oPhone.setValueState("Error");
                oPhone.setValueStateText("Invalid format (e.g. +62 812-3456-7890)");
                aMessages.push({ key: "phoneNo", text: "Phone Number: invalid format" });
                bValid = false;
            }

            // Email — format check (optional field)
            var oEmail = this.byId("inpEmail");
            var sEmail = oEmail.getValue().trim();
            if (sEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sEmail)) {
                oEmail.setValueState("Error");
                oEmail.setValueStateText("Invalid email address format");
                aMessages.push({ key: "email", text: "Email: invalid format" });
                bValid = false;
            }

            // Birth Date — must be at least 18 years old
            var oDp = this.byId("dpBirthDate");
            var oBirth = oDp.getDateValue();
            if (oBirth) {
                var oToday = new Date();
                var nAge = oToday.getFullYear() - oBirth.getFullYear();
                var nM = oToday.getMonth() - oBirth.getMonth();
                if (nM < 0 || (nM === 0 && oToday.getDate() < oBirth.getDate())) {
                    nAge--;
                }
                if (nAge < 18) {
                    oDp.setValueState("Error");
                    oDp.setValueStateText("Employee must be at least 18 years old");
                    aMessages.push({ key: "birthDate", text: "Birth Date: must be at least 18 years old" });
                    bValid = false;
                }
            }

            var oVM = this.getView().getModel("view");
            oVM.setProperty("/messages", aMessages);
            oVM.setProperty("/messageCount", aMessages.length);
            return bValid;
        },

        onMessagePopoverPress: function (oEvent) {
            var that = this;
            if (!this._oMessagePopover) {
                this._oMessagePopover = new MessagePopover({
                    items: {
                        path: "view>/messages",
                        template: new MessageItem({
                            title: "{view>text}",
                            type: "Error"
                        })
                    }
                });
                this.getView().addDependent(this._oMessagePopover);
            }
            this._oMessagePopover.toggle(oEvent.getSource());
        },

        // Calculate Total Salary via OData Function Import
        onCalculateSalary: function () {
            var that = this;
            var oModel = this.getView().getModel();

            BusyIndicator.show(0);
            oModel.callFunction("/CalculateTotalSalary", {
                method: "POST",
                urlParameters: {
                    EmployeeId: this._sEmployeeId || ""
                },
                success: function (oData) {
                    BusyIndicator.hide();
                    var oResult = oData.CalculateTotalSalary || oData;
                    that.byId("txtSalaryTotal").setText(
                        (oResult.SalaryTotal || "") + " " + (oResult.CurrencyCode || "")
                    );
                },
                error: function (oError) {
                    BusyIndicator.hide();
                    MessageBox.error(that._getBackendErrorMessage(oError));
                }
            });
        },

        // Extract real error message from OData backend response
        _getBackendErrorMessage: function (oError) {
            try {
                var oBody = JSON.parse(oError.responseText || (oError.response && oError.response.body));
                return oBody.error.message.value;
            } catch (e) {
                return oError.message || "An unexpected error occurred.";
            }
        }

    });
});
