namespace JewelryShop.API.Application.Services.Returns;

public class ReturnException : Exception
{
    public ReturnException(string message) : base(message) { }
}

public sealed class ReturnNotFoundException : ReturnException
{
    public ReturnNotFoundException(Guid returnId) : base($"Return request '{returnId}' was not found.") { }
}

public sealed class ReturnAccessDeniedException : ReturnException
{
    public ReturnAccessDeniedException() : base("You do not have access to this return request.") { }
}

public sealed class ReturnValidationException : ReturnException
{
    public ReturnValidationException(string message) : base(message) { }
}
