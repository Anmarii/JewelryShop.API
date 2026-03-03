namespace JewelryShop.API.Application.Services.Payments;

public interface IPaymentProviderResolver
{
    IPaymentProvider Resolve(string providerName);
}

public class PaymentProviderResolver : IPaymentProviderResolver
{
    private readonly IEnumerable<IPaymentProvider> _providers;

    public PaymentProviderResolver(IEnumerable<IPaymentProvider> providers)
    {
        _providers = providers;
    }

    public IPaymentProvider Resolve(string providerName)
    {
        var p = _providers.FirstOrDefault(x =>
            string.Equals(x.Name, providerName, StringComparison.OrdinalIgnoreCase));

        if (p is null)
            throw new InvalidOperationException($"Payment provider not registered: {providerName}");

        return p;
    }
}