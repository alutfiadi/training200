sap.ui.define([
    "com/accenture/training200/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "sap/ui/core/Fragment",
    "sap/ui/export/Spreadsheet",
    "sap/ui/export/library",
    "com/accenture/training200/formatter/formatter"
], function (BaseController, JSONModel, Filter, FilterOperator, MessageBox, Fragment, Spreadsheet, exportLibrary, formatter) {
    "use strict";

    var EdmType = exportLibrary.EdmType;

    return BaseController.extend("com.accenture.training200.controller.Home", {

        formatter: formatter,

        onInit: function () {
            var oViewModel = new JSONModel({
                editMode: false,
                createMode: false,
                busy: false,
                delay: 0
            });
            this.getView().setModel(oViewModel, "view");

            this.getRouter().getRoute("RouteHome").attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function () {
            // Refresh table data when navigating back
            var oTable = this.byId("employeeTable");
            var oBinding = oTable.getBinding("items");
            if (oBinding) {
                oBinding.refresh();
            }
        },

        onSearch: function () {
            var aFilters = [];
            var sQuery = this.byId("searchField").getValue();
            var sDepartment = this.byId("departmentSelect").getSelectedKey();
            var sStatus = this.byId("statusSelect").getSelectedKey();

            if (sQuery) {
                aFilters.push(new Filter({
                    filters: [
                        new Filter("EmployeeId", FilterOperator.Contains, sQuery),
                        new Filter("EmployeeName", FilterOperator.Contains, sQuery)
                    ],
                    and: false
                }));
            }

            if (sDepartment) {
                aFilters.push(new Filter("DepartmentId", FilterOperator.EQ, sDepartment));
            }

            if (sStatus) {
                aFilters.push(new Filter("Status", FilterOperator.EQ, sStatus));
            }

            var oTable = this.byId("employeeTable");
            var oBinding = oTable.getBinding("items");
            oBinding.filter(aFilters);
        },

        onReset: function () {
            this.byId("searchField").setValue("");
            this.byId("departmentSelect").setSelectedKey("");
            this.byId("statusSelect").setSelectedKey("");
            var oBinding = this.byId("employeeTable").getBinding("items");
            oBinding.filter([]);
        },

        onExport: function () {
            var oTable = this.byId("employeeTable");
            var oBinding = oTable.getBinding("items");
            var oBundle = this.getResourceBundle();

            var aCols = [
                { label: oBundle.getText("employeeId"), property: "EmployeeId", type: EdmType.String },
                { label: oBundle.getText("employeeName"), property: "EmployeeName", type: EdmType.String },
                { label: oBundle.getText("birthDate"), property: "BirthDate", type: EdmType.Date },
                { label: oBundle.getText("email"), property: "Email", type: EdmType.String },
                { label: oBundle.getText("phoneNo"), property: "PhoneNo", type: EdmType.String },
                { label: oBundle.getText("hireDate"), property: "HireDate", type: EdmType.Date },
                { label: oBundle.getText("departmentName"), property: "DepartmentName", type: EdmType.String },
                { label: oBundle.getText("salary"), property: "Salary", type: EdmType.Number },
                { label: oBundle.getText("currencyCode"), property: "CurrencyCode", type: EdmType.String },
                { label: oBundle.getText("status"), property: "Status", type: EdmType.String }
            ];

            var oSettings = {
                workbook: { columns: aCols },
                dataSource: oBinding,
                fileName: "Employees.xlsx"
            };

            var oSheet = new Spreadsheet(oSettings);
            oSheet.build().finally(function () {
                oSheet.destroy();
            });
        },

        onCreate: function () {
            this.getRouter().navTo("RouteDetail", { employeeId: "new" });
        },

        onDelete: function (oEvent) {
            this._sDeletePath = oEvent.getSource().getBindingContext().getPath();
            var that = this;

            if (!this._pDeleteDialog) {
                this._pDeleteDialog = Fragment.load({
                    id: this.getView().getId(),
                    name: "com.accenture.training200.fragment.DeleteConfirm",
                    controller: this
                }).then(function (oDialog) {
                    that.getView().addDependent(oDialog);
                    return oDialog;
                });
            }

            this._pDeleteDialog.then(function (oDialog) {
                oDialog.open();
            });
        },

        onConfirmDelete: function () {
            var that = this;
            var oModel = this.getView().getModel();
            var sPath = this._sDeletePath;
            var oBundle = this.getResourceBundle();

            this.setBusy(true);

            new Promise(function (resolve, reject) {
                oModel.remove(sPath, {
                    success: function () { resolve(); },
                    error: function (oError) { reject(oError); }
                });
            }).then(function () {
                that.setBusy(false);
                sap.m.MessageToast.show(oBundle.getText("deleteSuccess"));
            }).catch(function (oError) {
                that.setBusy(false);
                MessageBox.error(oBundle.getText("deleteError"));
            });

            this.byId("deleteConfirmDialog").close();
        },

        onCancelDelete: function () {
            this.byId("deleteConfirmDialog").close();
        },

        onRowPress: function (oEvent) {
            var sEmployeeId = oEvent.getSource().getBindingContext().getProperty("EmployeeId");
            this.getRouter().navTo("RouteDetail", { employeeId: sEmployeeId });
        }

    });
});
