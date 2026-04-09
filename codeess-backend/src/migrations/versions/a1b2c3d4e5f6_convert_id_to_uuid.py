"""convert id to uuid

Revision ID: a1b2c3d4e5f6
Revises: 17ef372effb3
Create Date: 2026-04-05 12:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '17ef372effb3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Drop the primary key constraint
    op.drop_constraint('users_pkey', 'users', type_='primary')
    
    # Remove default value before dropping sequence
    op.alter_column('users', 'id', server_default=None)
    
    # Drop the sequence if it exists
    op.execute('DROP SEQUENCE IF EXISTS users_id_seq CASCADE')
    
    # Alter the column type from Integer to UUID using raw SQL
    op.execute('ALTER TABLE users ALTER COLUMN id TYPE uuid USING (gen_random_uuid())')
    
    # Re-add the primary key constraint
    op.create_primary_key('users_pkey', 'users', ['id'])


def downgrade() -> None:
    """Downgrade schema."""
    # Drop the primary key constraint
    op.drop_constraint('users_pkey', 'users', type_='primary')
    
    # Alter the column back to Integer
    op.alter_column('users', 'id',
                    existing_type=postgresql.UUID(as_uuid=True),
                    type_=sa.Integer(),
                    existing_nullable=False)
    
    # Re-create the sequence and primary key
    op.execute("CREATE SEQUENCE users_id_seq OWNED BY users.id")
    op.execute("ALTER TABLE users ALTER COLUMN id SET DEFAULT nextval('users_id_seq')")
    op.create_primary_key('users_pkey', 'users', ['id'])
