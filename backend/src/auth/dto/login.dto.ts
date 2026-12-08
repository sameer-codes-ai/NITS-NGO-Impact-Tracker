import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Invalid email address' })
  @MaxLength(254)
  email: string;

  @IsNotEmpty({ message: 'Password is required' })
  @IsString()
  @MaxLength(1024)
  password: string;
}
