Pod::Spec.new do |s|
  s.name           = 'Mopro'
  s.version        = '1.0.0'
  s.summary        = 'Mopro ZK Proving Module'
  s.description    = 'Native module for ZK proof generation'
  s.author         = ''
  s.homepage       = 'https://zkmopro.org'
  s.platforms      = { :ios => '13.4', :tvos => '13.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  
  s.vendored_frameworks = 'MoproiOSBindings/MoproBindings.xcframework'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
