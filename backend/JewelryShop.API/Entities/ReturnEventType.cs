namespace JewelryShop.API.Entities;

public enum ReturnEventType
{
    Created = 0,
    Approved = 1,
    Rejected = 2,
    LabelGenerated = 3,
    PackageReceived = 4,
    InspectionPassed = 5,
    InspectionFailed = 6,
    RefundRequested = 7,
    RefundCompleted = 8,
    Closed = 9,
    RefundFailed = 10
}