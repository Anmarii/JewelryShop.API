using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.Email;
using JewelryShop.API.Application.Services.Auth;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Customers;
using JewelryShop.API.Application.Services.Orders;
using JewelryShop.API.Application.Services.Payments;
using JewelryShop.API.Application.Services.Products;
using JewelryShop.API.Application.Services.Returns;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Stripe;
using System.IO;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;


//var builder = WebApplication.CreateBuilder(args);
WebApplicationBuilder builder;
try
{
    builder = WebApplication.CreateBuilder(args);
}
catch (Exception ex) when (ex is InvalidDataException || ex is FormatException || ex is JsonException)
{
    Console.Error.WriteLine("Failed to load application configuration. Check appsettings.json/appsettings.Development.json for malformed JSON (missing braces/commas).");
    throw;
}

StripeConfiguration.ApiKey = builder.Configuration["Stripe:SecretKey"];

builder.Services.AddDbContext<AppDbContext>(opt =>
{
    opt.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        npgsql => npgsql.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery)
    );

    if (builder.Environment.IsDevelopment())
    {
        opt.EnableSensitiveDataLogging();
        opt.EnableDetailedErrors();
        opt.LogTo(Console.WriteLine, LogLevel.Information);
    }
});

builder.Services.Configure<AuthOptions>(builder.Configuration.GetSection(AuthOptions.SectionName));
var authOptions = builder.Configuration.GetSection(AuthOptions.SectionName).Get<AuthOptions>() ?? new AuthOptions();
if (string.IsNullOrWhiteSpace(authOptions.JwtKey) || authOptions.JwtKey.Length < 32)
{
    throw new InvalidOperationException("Auth:JwtKey must be configured and at least 32 characters long.");
}

var jwtSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(authOptions.JwtKey));

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateIssuerSigningKey = true,
        ValidateLifetime = true,
        ValidIssuer = authOptions.Issuer,
        ValidAudience = authOptions.Audience,
        IssuerSigningKey = jwtSigningKey,
        ClockSkew = TimeSpan.FromMinutes(1)
    };

    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            if (!string.IsNullOrWhiteSpace(context.Token))
                return Task.CompletedTask;

            if (context.Request.Cookies.TryGetValue(authOptions.CookieName, out var token))
            {
                context.Token = token;
            }

            return Task.CompletedTask;
        }
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy =>
        policy.RequireRole(AuthRoles.Admin));
});

builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "JewelryShop API", Version = "v1" });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Use: Bearer {token}"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddHttpContextAccessor();

builder.Services.AddScoped<
    JewelryShop.API.Application.Services.Products.IProductService,
    JewelryShop.API.Application.Services.Products.ProductService>();
builder.Services.AddScoped<ICartService, CartService>();
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddScoped<IPaymentService, PaymentService>();
builder.Services.AddScoped<IPaymentProviderResolver, PaymentProviderResolver>();
builder.Services.AddScoped<StripeCheckoutSessionStarter>();
builder.Services.AddScoped<StripeWebhookProcessor>();
builder.Services.AddScoped<IStripeRefundClient, StripeRefundClient>();
builder.Services.AddScoped<IPaymentProvider, StripePaymentProvider>();
builder.Services.AddScoped<IPaymentProvider, PayPalPaymentProvider>();
builder.Services.AddScoped<ICustomerNumberService, CustomerNumberService>();
builder.Services.AddScoped<IAccountAuthService, AccountAuthService>();
builder.Services.AddScoped<IReturnService, ReturnService>();
builder.Services.Configure<EmailOptions>(builder.Configuration.GetSection(EmailOptions.SectionName));
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
builder.Services.AddScoped<JwtIssuer>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", p =>
        p.WithOrigins("http://localhost:3000")
         .AllowAnyHeader()
         .AllowAnyMethod()
         .AllowCredentials()
    );
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseCors("DevCors");

app.UseAuthentication();
app.UseAuthorization();


using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    if (!db.ShippingMethods.Any())
    {
        db.ShippingMethods.AddRange(
            new ShippingMethod
            {
                Id = Guid.NewGuid(),
                Code = "courier_standard",
                Name = "Kurier standard",
                Description = "Dostawa kurierska 2-3 dni robocze",
                Price = 14.99m,
                Carrier = "DPD",
                EstimatedDaysMin = 2,
                EstimatedDaysMax = 3,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            },
            new ShippingMethod
            {
                Id = Guid.NewGuid(),
                Code = "courier_express",
                Name = "Kurier express",
                Description = "Dostawa następnego dnia",
                Price = 24.99m,
                Carrier = "DHL",
                EstimatedDaysMin = 1,
                EstimatedDaysMax = 1,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            },
            new ShippingMethod
            {
                Id = Guid.NewGuid(),
                Code = "personal_pickup",
                Name = "Odbiór osobisty",
                Description = "Odbiór w salonie",
                Price = 0m,
                Carrier = "Pickup",
                EstimatedDaysMin = 0,
                EstimatedDaysMax = 0,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            }
        );
        db.SaveChanges();
    }
}

app.MapControllers();

app.Run();