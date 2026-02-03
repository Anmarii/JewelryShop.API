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
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Product>()
                .HasIndex(p => p.Slug)
                .IsUnique();
        }

    }
}
