using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Application.Interfaces.Repositories
{
    public interface IUnitOfWork
    {

        IRepository<T> GetRepository<T>()
            where T : class;

        Task<int> SaveChangesAsync(
            CancellationToken cancellationToken = default);
    }
}
