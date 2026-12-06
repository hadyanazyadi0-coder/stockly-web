import mysql from 'mysql2/promise';

let pool: mysql.Pool | null = null;

export function getDbPool(): mysql.Pool {
  if (!pool) {
    const useSsl = process.env.DB_SSL?.toLowerCase() === 'true';

    pool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD ?? 'H@dy@n123',
      database: process.env.DB_NAME || 'stockly',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      decimalNumbers: true,
      dateStrings: true, // mengembalikan DATE/DATETIME sebagai string 'YYYY-MM-DD'
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }
  return pool;
}

export async function query<T = any>(sql: string, params: any[] = []): Promise<T> {
  const db = getDbPool();
  const [results] = await db.query(sql, params);
  return results as T;
}

export async function execute(sql: string, params: any[] = []): Promise<mysql.ResultSetHeader> {
  const db = getDbPool();
  const [result] = await db.execute(sql, params);
  return result as mysql.ResultSetHeader;
}

export async function withTransaction<T>(
  callback: (connection: mysql.PoolConnection) => Promise<T>
): Promise<T> {
  const db = getDbPool();
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

const db = {
  getDbPool,
  query,
  execute,
  withTransaction,
};

export default db;
