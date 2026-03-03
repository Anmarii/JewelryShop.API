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
        public DbSet<AppUser> Users => Set<AppUser>();



        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Product>()
                .HasIndex(p => p.Slug)
                .IsUnique();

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
                b.Property(x => x.TotalAmount).HasColumnType("numeric(18,2)");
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
