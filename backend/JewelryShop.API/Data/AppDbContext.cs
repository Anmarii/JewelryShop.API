using JewelryShop.API.Entities;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<Product> Products => Set<Product>();
        public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();
        public DbSet<InventoryItem> InventoryItems => Set<InventoryItem>();
        public DbSet<ProductImage> ProductImages => Set<ProductImage>();
        public DbSet<Cart> Carts => Set<Cart>();
        public DbSet<CartItem> CartItems => Set<CartItem>();
        public DbSet<Order> Orders => Set<Order>();
        public DbSet<OrderItem> OrderItems => Set<OrderItem>();
        public DbSet<OrderStockReservation> OrderStockReservations => Set<OrderStockReservation>();
        public DbSet<ProcessedWebhookEvent> ProcessedWebhookEvents => Set<ProcessedWebhookEvent>();
        public DbSet<Payment> Payments => Set<Payment>();
        public DbSet<ReturnRequest> ReturnRequests => Set<ReturnRequest>();
        public DbSet<ReturnRequestLine> ReturnRequestLines => Set<ReturnRequestLine>();
        public DbSet<ReturnRequestEvent> ReturnRequestEvents => Set<ReturnRequestEvent>();
        public DbSet<ReturnShipment> ReturnShipments => Set<ReturnShipment>();
        public DbSet<AppUser> Users => Set<AppUser>();
        public DbSet<Shipment> Shipments => Set<Shipment>();
        public DbSet<ShippingMethod> ShippingMethods => Set<ShippingMethod>();
        public DbSet<OrderStatusHistory> OrderStatusHistory => Set<OrderStatusHistory>();

        public DbSet<Collection> Collections => Set<Collection>();
        public DbSet<ProductCollection> ProductCollections => Set<ProductCollection>();
        public DbSet<CollectionSection> CollectionSections => Set<CollectionSection>();
        public DbSet<CollectionMedia> CollectionMedia => Set<CollectionMedia>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Product>(b =>
            {
                b.HasIndex(p => p.Slug).IsUnique();
                b.Property(p => p.Name).HasMaxLength(200).IsRequired();
                b.Property(p => p.NameDe).HasMaxLength(200);
                b.Property(p => p.Description).HasMaxLength(4000);
                b.Property(p => p.DescriptionDe).HasMaxLength(4000);
                b.Property(p => p.MetaDescription).HasMaxLength(320);
                b.Property(p => p.MetaDescriptionDe).HasMaxLength(320);
            });

            modelBuilder.Entity<ProductCollection>(b =>
            {
                b.HasKey(x => new { x.ProductId, x.CollectionId });

                b.HasOne(x => x.Product)
                    .WithMany(x => x.ProductCollections)
                    .HasForeignKey(x => x.ProductId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasOne(x => x.Collection)
                    .WithMany(x => x.ProductCollections)
                    .HasForeignKey(x => x.CollectionId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasIndex(x => new { x.CollectionId, x.SortOrder });
            });

            modelBuilder.Entity<Collection>(b =>
            {
                b.HasIndex(x => x.Slug).IsUnique();
                b.Property(x => x.Name).HasMaxLength(128).IsRequired();
                b.Property(x => x.Slug).HasMaxLength(160).IsRequired();
                b.Property(x => x.Description).HasMaxLength(512);
                b.Property(x => x.HeroTitle).HasMaxLength(160);
                b.Property(x => x.HeroSubtitle).HasMaxLength(512);
                b.Property(x => x.HeroImageUrl).HasMaxLength(1024);
                b.Property(x => x.HeroPrimaryCtaLabel).HasMaxLength(64);
                b.Property(x => x.HeroPrimaryCtaUrl).HasMaxLength(512);
                b.Property(x => x.HeroSecondaryCtaLabel).HasMaxLength(64);
                b.Property(x => x.HeroSecondaryCtaUrl).HasMaxLength(512);
                b.Property(x => x.IntroTitle).HasMaxLength(160);
                b.Property(x => x.IntroText).HasMaxLength(2048);
                b.Property(x => x.SeoTitle).HasMaxLength(160);
                b.Property(x => x.SeoDescription).HasMaxLength(320);

                b.HasMany(x => x.Sections)
                    .WithOne(x => x.Collection)
                    .HasForeignKey(x => x.CollectionId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasMany(x => x.Media)
                    .WithOne(x => x.Collection)
                    .HasForeignKey(x => x.CollectionId)
                    .OnDelete(DeleteBehavior.Cascade);
            });


            modelBuilder.Entity<CollectionSection>(b =>
            {
                b.Property(x => x.Title).HasMaxLength(160).IsRequired();
                b.Property(x => x.Content).HasMaxLength(4000).IsRequired();
                b.Property(x => x.ImageUrl).HasMaxLength(1024);
                b.Property(x => x.Layout).HasMaxLength(16).IsRequired();
                b.HasIndex(x => new { x.CollectionId, x.SortOrder });
            });

            modelBuilder.Entity<CollectionMedia>(b =>
            {
                b.Property(x => x.ImageUrl).HasMaxLength(1024).IsRequired();
                b.Property(x => x.AltText).HasMaxLength(256);
                b.Property(x => x.Caption).HasMaxLength(512);
                b.HasIndex(x => new { x.CollectionId, x.SortOrder });
            });

            modelBuilder.Entity<Cart>()
                .HasMany(c => c.Items)
                .WithOne(i => i.Cart)
                .HasForeignKey(i => i.CartId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<CartItem>()
                .HasOne(i => i.ProductVariant)
                .WithMany()
                .HasForeignKey(i => i.ProductVariantId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<CartItem>()
                .Property(x => x.UnitPrice)
                .HasColumnType("numeric(18,2)");

            modelBuilder.Entity<Order>(b =>
            {
                b.HasMany(o => o.Items)
                    .WithOne(i => i.Order)
                    .HasForeignKey(i => i.OrderId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasMany(o => o.Shipments)
                    .WithOne(s => s.Order)
                    .HasForeignKey(s => s.OrderId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasMany(o => o.StatusHistory)
                    .WithOne(h => h.Order)
                    .HasForeignKey(h => h.OrderId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.Property(x => x.SubtotalAmount).HasColumnType("numeric(18,2)");
                b.Property(x => x.ShippingAmount).HasColumnType("numeric(18,2)");
                b.Property(x => x.DiscountAmount).HasColumnType("numeric(18,2)");
                b.Property(x => x.TotalAmount).HasColumnType("numeric(18,2)");

                b.HasIndex(x => x.OrderNumber).IsUnique();

                b.OwnsOne(x => x.BillingAddress, a =>
                {
                    a.Property(p => p.FullName).HasColumnName("BillingFullName").HasMaxLength(128);
                    a.Property(p => p.Company).HasColumnName("BillingCompany").HasMaxLength(128);
                    a.Property(p => p.Line1).HasColumnName("BillingLine1").HasMaxLength(128);
                    a.Property(p => p.Line2).HasColumnName("BillingLine2").HasMaxLength(128);
                    a.Property(p => p.PostalCode).HasColumnName("BillingPostalCode").HasMaxLength(64);
                    a.Property(p => p.City).HasColumnName("BillingCity").HasMaxLength(128);
                    a.Property(p => p.Country).HasColumnName("BillingCountry").HasMaxLength(128);
                    a.Property(p => p.Region).HasColumnName("BillingRegion").HasMaxLength(128);
                    a.Property(p => p.Phone).HasColumnName("BillingPhone").HasMaxLength(32);
                });

                b.OwnsOne(x => x.ShippingAddress, a =>
                {
                    a.Property(p => p.FullName).HasColumnName("ShippingFullName").HasMaxLength(128);
                    a.Property(p => p.Company).HasColumnName("ShippingCompany").HasMaxLength(128);
                    a.Property(p => p.Line1).HasColumnName("ShippingLine1").HasMaxLength(128);
                    a.Property(p => p.Line2).HasColumnName("ShippingLine2").HasMaxLength(128);
                    a.Property(p => p.PostalCode).HasColumnName("ShippingPostalCode").HasMaxLength(64);
                    a.Property(p => p.City).HasColumnName("ShippingCity").HasMaxLength(128);
                    a.Property(p => p.Country).HasColumnName("ShippingCountry").HasMaxLength(128);
                    a.Property(p => p.Region).HasColumnName("ShippingRegion").HasMaxLength(128);
                    a.Property(p => p.Phone).HasColumnName("ShippingPhone").HasMaxLength(32);
                });
            });

            modelBuilder.Entity<OrderItem>(b =>
            {
                b.HasOne(i => i.ProductVariant)
                    .WithMany()
                    .HasForeignKey(i => i.ProductVariantId)
                    .OnDelete(DeleteBehavior.Restrict);

                b.Property(x => x.UnitPriceSnapshot).HasColumnType("numeric(18,2)");
                b.Property(x => x.LineTotalSnapshot).HasColumnType("numeric(18,2)");
            });

            modelBuilder.Entity<OrderStockReservation>(b =>
            {
                b.HasOne(r => r.Order)
                    .WithMany(o => o.StockReservations)
                    .HasForeignKey(r => r.OrderId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasOne(r => r.ProductVariant)
                    .WithMany()
                    .HasForeignKey(r => r.ProductVariantId)
                    .OnDelete(DeleteBehavior.Restrict);

                b.HasIndex(r => new { r.OrderId, r.ProductVariantId }).IsUnique();
            });

            modelBuilder.Entity<ReturnRequest>(b =>
            {
                b.HasIndex(x => x.RmaNumber).IsUnique();
                modelBuilder.Entity<ReturnRequest>(b =>
                {
                    b.HasIndex(x => x.RmaNumber).IsUnique();
                    b.Property(x => x.EstimatedRefundAmount).HasColumnType("numeric(18,2)");
                    b.Property(x => x.FinalRefundAmount).HasColumnType("numeric(18,2)");

                    b.HasOne(x => x.Order)
                        .WithMany(o => o.ReturnRequests)
                        .HasForeignKey(x => x.OrderId)
                        .OnDelete(DeleteBehavior.Restrict);

                    b.HasOne(x => x.User)
                        .WithMany()
                        .HasForeignKey(x => x.UserId)
                        .OnDelete(DeleteBehavior.Restrict);

                    b.HasMany(x => x.Lines)
                        .WithOne(x => x.ReturnRequest)
                        .HasForeignKey(x => x.ReturnRequestId)
                        .OnDelete(DeleteBehavior.Cascade);

                    b.HasMany(x => x.Events)
                        .WithOne(x => x.ReturnRequest)
                        .HasForeignKey(x => x.ReturnRequestId)
                        .OnDelete(DeleteBehavior.Cascade);

                    b.HasMany(x => x.Shipments)
                        .WithOne(x => x.ReturnRequest)
                        .HasForeignKey(x => x.ReturnRequestId)
                        .OnDelete(DeleteBehavior.Cascade);
                });
                b.Property(x => x.EstimatedRefundAmount).HasColumnType("numeric(18,2)");
                b.Property(x => x.FinalRefundAmount).HasColumnType("numeric(18,2)");

                b.HasOne(x => x.Order)
                    .WithMany(o => o.ReturnRequests)
                    .HasForeignKey(x => x.OrderId)
                    .OnDelete(DeleteBehavior.Restrict);

                b.HasOne(x => x.User)
                    .WithMany()
                    .HasForeignKey(x => x.UserId)
                    .OnDelete(DeleteBehavior.Restrict);

                b.HasMany(x => x.Lines)
                    .WithOne(x => x.ReturnRequest)
                    .HasForeignKey(x => x.ReturnRequestId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasMany(x => x.Events)
                    .WithOne(x => x.ReturnRequest)
                    .HasForeignKey(x => x.ReturnRequestId)
                    .OnDelete(DeleteBehavior.Cascade);

                b.HasMany(x => x.Shipments)
                    .WithOne(x => x.ReturnRequest)
                    .HasForeignKey(x => x.ReturnRequestId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<ReturnRequestLine>(b =>
            {
                b.Property(x => x.UnitPriceSnapshot).HasColumnType("numeric(18,2)");
                b.Property(x => x.LineRefundAmount).HasColumnType("numeric(18,2)");

                b.HasOne(x => x.OrderItem)
                    .WithMany()
                    .HasForeignKey(x => x.OrderItemId)
                    .OnDelete(DeleteBehavior.Restrict);

                b.HasOne(x => x.ProductVariant)
                    .WithMany()
                    .HasForeignKey(x => x.ProductVariantId)
                    .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<ShippingMethod>(b =>
            {
                b.HasIndex(x => x.Code).IsUnique();
                b.Property(x => x.Price).HasColumnType("numeric(18,2)");
                b.Property(x => x.FreeShippingThreshold).HasColumnType("numeric(18,2)");
            });

            modelBuilder.Entity<Payment>()
                .HasIndex(p => new { p.Provider, p.ProviderSessionId });

            modelBuilder.Entity<Payment>()
                .HasIndex(p => new { p.Provider, p.ProviderPaymentId });

            modelBuilder.Entity<ProcessedWebhookEvent>()
                .HasIndex(x => x.StripeEventId)
                .IsUnique();

            modelBuilder.Entity<AppUser>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<AppUser>()
                .HasIndex(u => u.CustomerNumber)
                .IsUnique();

            modelBuilder.Entity<AppUser>()
                .Property(u => u.Role)
                .HasMaxLength(32)
                 .HasDefaultValue(JewelryShop.API.Application.Auth.AuthRoles.Customer)
                .IsRequired();

            modelBuilder.Entity<Order>()
                .HasOne(o => o.User)
                .WithMany()
                .HasForeignKey(o => o.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Order>()
                .Property(o => o.CustomerEmail)
                .HasMaxLength(256)
                .IsRequired();
        }
    }
}